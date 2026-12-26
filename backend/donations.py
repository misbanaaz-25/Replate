import os

import jwt
from fastapi import APIRouter, Depends, HTTPException
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from database import get_db
from models import Donation

router = APIRouter(prefix="/donations", tags=["donations"])
bearer = HTTPBearer()


def current_user(creds: HTTPAuthorizationCredentials = Depends(bearer)):
    try:
        return jwt.decode(creds.credentials, os.environ["SECRET_KEY"], algorithms=["HS256"])
    except jwt.InvalidTokenError:
        raise HTTPException(401, "Please login again")


class DonationData(BaseModel):
    food_name: str = Field(min_length=1, max_length=150)
    quantity: str = Field(min_length=1, max_length=50)
    pickup_address: str = Field(min_length=1, max_length=255)


@router.post("")
def create_donation(data: DonationData, user=Depends(current_user), db: Session = Depends(get_db)):
    if user["role"] != "Donor":
        raise HTTPException(403, "Only donors can donate")
    donation = Donation(donor_id=int(user["sub"]), **data.model_dump())
    db.add(donation)
    db.commit()
    db.refresh(donation)
    return donation


@router.get("")
def list_donations(user=Depends(current_user), db: Session = Depends(get_db)):
    return db.query(Donation).filter(Donation.status == "available").order_by(Donation.id.desc()).all()





@router.post("/{donation_id}/accept")
def accept_donation(donation_id: int, user=Depends(current_user), db: Session = Depends(get_db)):
    if user["role"] != "NGO":
        raise HTTPException(403, "Only NGOs can accept")
    updated = db.query(Donation).filter(
        Donation.id == donation_id, Donation.status == "available"
    ).update({"status": "accepted"})
    db.commit()
    if not updated:
        raise HTTPException(409, "Donation is not available")
    return {"id": donation_id, "status": "accepted"}




@router.get("/stats")
def stats(user=Depends(current_user), db: Session = Depends(get_db)):
    accepted = db.query(Donation).filter(Donation.status == "accepted")
    mine = accepted.filter(Donation.donor_id == int(user["sub"])).count()
    return {"mine": mine, "total": accepted.count()}