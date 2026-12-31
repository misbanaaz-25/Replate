import os
from datetime import date
from typing import Literal

import jwt
from fastapi import APIRouter, Depends, HTTPException
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from pydantic import BaseModel, Field
from sqlalchemy import Column, DateTime, Integer, String, func, or_
from sqlalchemy.orm import Session

from database import Base, get_db
from models import Donation, User

router = APIRouter(prefix="/donations", tags=["donations"])
bearer = HTTPBearer()


class Notification(Base):
    __tablename__ = "notifications"

    id = Column(Integer, primary_key=True)
    user_id = Column(Integer, nullable=False, index=True)
    text = Column(String(255), nullable=False)
    created_at = Column(DateTime, server_default=func.now())


def notify(db: Session, user_id: int, text: str):
    db.add(Notification(user_id=user_id, text=text[:255]))


def current_user(creds: HTTPAuthorizationCredentials = Depends(bearer)):
    try:
        return jwt.decode(creds.credentials, os.environ["SECRET_KEY"], algorithms=["HS256"])
    except jwt.InvalidTokenError:
        raise HTTPException(401, "Please login again")


class CityData(BaseModel):
    city: str = Field(min_length=2, max_length=80)


class DonationData(BaseModel):
    food_name: str = Field(min_length=1, max_length=150)
    quantity: str = Field(min_length=1, max_length=50)
    diet: Literal["Veg", "Non-veg"]
    pickup_address: str = Field(min_length=1, max_length=255)
    city: str | None = Field(default=None, max_length=80)
    pickup_date: date | None = None
    ngo_id: int | None = None
    latitude: float | None = Field(default=None, ge=-90, le=90)
    longitude: float | None = Field(default=None, ge=-180, le=180)


def clean(city: str | None):
    return city.strip().title() if city else None


@router.post("/city")
def set_city(data: CityData, user=Depends(current_user), db: Session = Depends(get_db)):
    me = db.get(User, int(user["sub"]))
    me.city = clean(data.city)
    db.commit()
    return {"city": me.city}


@router.get("/ngos")
def list_ngos(city: str, user=Depends(current_user), db: Session = Depends(get_db)):
    ngos = db.query(User).filter(User.role == "NGO", User.city == clean(city)).all()
    return [{"id": n.id, "name": n.name} for n in ngos]


@router.get("/notifications")
def notifications(user=Depends(current_user), db: Session = Depends(get_db)):
    rows = (
        db.query(Notification)
        .filter(Notification.user_id == int(user["sub"]))
        .order_by(Notification.id.desc())
        .limit(50)
        .all()
    )
    return [{"id": n.id, "text": n.text} for n in rows]


@router.post("")
def create_donation(data: DonationData, user=Depends(current_user), db: Session = Depends(get_db)):
    if user["role"] != "Donor":
        raise HTTPException(403, "Only donors can donate")
    if data.pickup_date and data.pickup_date < date.today():
        raise HTTPException(400, "Pickup date cannot be in the past")
    values = data.model_dump()
    values["city"] = clean(data.city)
    donation = Donation(donor_id=int(user["sub"]), **values)
    db.add(donation)
    if data.ngo_id:
        notify(db, data.ngo_id, f"Naya donation aaya hai: {data.food_name}")
    db.commit()
    db.refresh(donation)
    return donation


@router.get("")
def list_donations(user=Depends(current_user), db: Session = Depends(get_db)):
    me = db.get(User, int(user["sub"]))
    rows = db.query(Donation).filter(
        Donation.status == "available",
        or_(Donation.ngo_id.is_(None), Donation.ngo_id == me.id),
    ).order_by(Donation.id.desc()).all()
    result = [
        {**{c.name: getattr(d, c.name) for c in Donation.__table__.columns},
         "same_city": bool(me.city) and d.city == me.city}
        for d in rows
    ]
    return sorted(result, key=lambda d: not d["same_city"])


@router.post("/{donation_id}/accept")
def accept_donation(donation_id: int, user=Depends(current_user), db: Session = Depends(get_db)):
    if user["role"] != "NGO":
        raise HTTPException(403, "Only NGOs can accept")
    updated = db.query(Donation).filter(
        Donation.id == donation_id,
        Donation.status == "available",
        or_(Donation.ngo_id.is_(None), Donation.ngo_id == int(user["sub"])),
    ).update({"status": "accepted", "ngo_id": int(user["sub"])}, synchronize_session=False)
    if not updated:
        raise HTTPException(409, "Donation is not available")
    donation = db.get(Donation, donation_id)
    notify(db, donation.donor_id, f"Aapka donation '{donation.food_name}' accept ho gaya")
    db.commit()
    return {"id": donation_id, "status": "accepted"}


@router.get("/stats")
def stats(user=Depends(current_user), db: Session = Depends(get_db)):
    accepted = db.query(Donation).filter(Donation.status.in_(["accepted", "delivered"]))
    mine = accepted.filter(Donation.donor_id == int(user["sub"])).count()
    return {"mine": mine, "total": accepted.count()}


class LocationData(BaseModel):
    latitude: float = Field(ge=-90, le=90)
    longitude: float = Field(ge=-180, le=180)


@router.post("/location")
def set_location(data: LocationData, user=Depends(current_user), db: Session = Depends(get_db)):
    me = db.get(User, int(user["sub"]))
    me.latitude, me.longitude = data.latitude, data.longitude
    db.commit()
    return data


@router.get("/location")
def get_location(user=Depends(current_user), db: Session = Depends(get_db)):
    me = db.get(User, int(user["sub"]))
    return {"latitude": me.latitude, "longitude": me.longitude}


@router.get("/pickups")
def pickups(user=Depends(current_user), db: Session = Depends(get_db)):
    if user["role"] != "Volunteer":
        raise HTTPException(403, "Only volunteers can see pickups")
    rows = db.query(Donation, User).join(User, User.id == Donation.ngo_id).filter(Donation.status == "accepted").all()
    return [
        {"id": d.id, "food_name": d.food_name, "quantity": d.quantity, "pickup_address": d.pickup_address,
         "latitude": d.latitude, "longitude": d.longitude, "ngo_name": n.name,
         "drop_latitude": n.latitude, "drop_longitude": n.longitude}
        for d, n in rows
    ]


@router.post("/{donation_id}/delivered")
def delivered(donation_id: int, user=Depends(current_user), db: Session = Depends(get_db)):
    if user["role"] != "Volunteer":
        raise HTTPException(403, "Only volunteers can deliver")
    updated = db.query(Donation).filter(
        Donation.id == donation_id, Donation.status == "accepted"
    ).update({"status": "delivered"})
    if not updated:
        raise HTTPException(409, "Delivery is not pending")
    donation = db.get(Donation, donation_id)
    for user_id in (donation.donor_id, donation.ngo_id):
        notify(db, user_id, f"'{donation.food_name}' deliver ho gaya")
    db.commit()
    return {"id": donation_id, "status": "delivered"}


@router.get("/mine")
def my_donations(user=Depends(current_user), db: Session = Depends(get_db)):
    return db.query(Donation).filter(Donation.donor_id == int(user["sub"])).order_by(Donation.id.desc()).all()