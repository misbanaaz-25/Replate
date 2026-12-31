import uuid
from pathlib import Path
from sqlalchemy import Column, DateTime, Integer, String, Text, func, or_

from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile
from pydantic import BaseModel, Field

from sqlalchemy.orm import Session

from database import Base, get_db
from donations import current_user
from models import Donation, User

router = APIRouter(prefix="/profile", tags=["profile"])
UPLOADS = Path(__file__).parent / "uploads"
UPLOADS.mkdir(exist_ok=True)
MAX_SIZE = 5 * 1024 * 1024


class NgoAbout(Base):
    __tablename__ = "ngo_about"

    user_id = Column(Integer, primary_key=True, autoincrement=False)
    about = Column(Text, nullable=False)

class NgoAddress(Base):
    __tablename__ = "ngo_address"

    user_id = Column(Integer, primary_key=True, autoincrement=False)
    address = Column(String(255), nullable=False)


class NgoPost(Base):
    __tablename__ = "ngo_posts"

    id = Column(Integer, primary_key=True)
    user_id = Column(Integer, nullable=False, index=True)
    image = Column(String(60), nullable=False)
    caption = Column(String(300), nullable=False, default="")
    created_at = Column(DateTime, server_default=func.now())


class UserPhoto(Base):
    __tablename__ = "user_photos"

    user_id = Column(Integer, primary_key=True, autoincrement=False)
    image = Column(String(60), nullable=False)


class ProfileData(BaseModel):
    name: str = Field(min_length=1, max_length=80)
    city: str = Field(default="", max_length=80)
    about: str = Field(default="", max_length=1000)
    address: str | None = Field(default=None, max_length=255)


@router.get("")
def my_profile(user=Depends(current_user), db: Session = Depends(get_db)):
    uid = int(user["sub"])
    me = db.get(User, uid)
    about = db.get(NgoAbout, uid)
    posts = db.query(NgoPost).filter(NgoPost.user_id == uid).order_by(NgoPost.id.desc()).all()
    photo = db.get(UserPhoto, uid)
    return {
        "photo": f"/uploads/{photo.image}" if photo else None,
        "name": me.name,
        "role": user["role"],
        "city": me.city,
        "about": about.about if about else "",
        "address": getattr(db.get(NgoAddress, uid), "address", ""),
        "donated": db.query(Donation).filter(Donation.donor_id == uid).count(),
        "accepted": db.query(Donation).filter(
            Donation.ngo_id == uid, Donation.status.in_(["accepted", "delivered"])
        ).count(),
        "posts": [{"id": p.id, "image": f"/uploads/{p.image}", "caption": p.caption} for p in posts],
    }


@router.put("")
def save_profile(data: ProfileData, user=Depends(current_user), db: Session = Depends(get_db)):
    uid = int(user["sub"])
    name = data.name.strip()
    if not name:
        raise HTTPException(400, "Name is required")
    me = db.get(User, uid)
    me.name = name
    me.city = data.city.strip() or None
    db.merge(NgoAbout(user_id=uid, about=data.about.strip()))
    if data.address is not None:
            db.merge(NgoAddress(user_id=uid, address=data.address.strip()))
    db.commit()
    return {"name": me.name}


def save_image(photo: UploadFile) -> str:
    data = photo.file.read(MAX_SIZE + 1)
    if len(data) > MAX_SIZE:
        raise HTTPException(413, "Photo must be under 5 MB")
    if data.startswith(b"\xff\xd8\xff"):
        ext = "jpg"
    elif data.startswith(b"\x89PNG"):
        ext = "png"
    else:
        raise HTTPException(400, "Only JPG or PNG photos")
    name = f"{uuid.uuid4().hex}.{ext}"
    (UPLOADS / name).write_bytes(data)
    return name


@router.post("/photo")
def set_photo(photo: UploadFile = File(...), user=Depends(current_user), db: Session = Depends(get_db)):
    uid = int(user["sub"])
    old = db.get(UserPhoto, uid)
    old_image = old.image if old else None
    name = save_image(photo)
    db.merge(UserPhoto(user_id=uid, image=name))
    db.commit()
    if old_image:
        (UPLOADS / old_image).unlink(missing_ok=True)
    return {"photo": f"/uploads/{name}"}


@router.post("/posts")
def add_post(
    photo: UploadFile = File(...),
    caption: str = Form("", max_length=300),
    user=Depends(current_user),
    db: Session = Depends(get_db),
):
    name = save_image(photo)
    post = NgoPost(user_id=int(user["sub"]), image=name, caption=caption.strip())
    db.add(post)
    db.commit()
    db.refresh(post)
    return {"id": post.id, "image": f"/uploads/{name}", "caption": post.caption}


@router.delete("/posts/{post_id}")
def delete_post(post_id: int, user=Depends(current_user), db: Session = Depends(get_db)):
    post = db.get(NgoPost, post_id)
    if not post or post.user_id != int(user["sub"]):
        raise HTTPException(404, "Post not found")
    (UPLOADS / post.image).unlink(missing_ok=True)
    db.delete(post)
    db.commit()
    return {"id": post_id}


@router.get("/ngos")
def search_ngos(q: str = "", user=Depends(current_user), db: Session = Depends(get_db)):
    me = db.get(User, int(user["sub"]))
    query = (
        db.query(User, NgoAddress.address, NgoAbout.about, UserPhoto.image)
        .outerjoin(NgoAddress, NgoAddress.user_id == User.id)
        .outerjoin(NgoAbout, NgoAbout.user_id == User.id)
        .outerjoin(UserPhoto, UserPhoto.user_id == User.id)
        .filter(func.lower(User.role) == "ngo")
    )
    term = q.strip()
    if term:
        query = query.filter(or_(*[
            column.contains(term, autoescape=True)
            for column in (User.name, User.city, NgoAddress.address)
        ]))
    rows = query.order_by(User.name).all()
    my_city = (me.city or "").lower()
    rows.sort(key=lambda row: (row[0].city or "").lower() != my_city)  # same city first
    return [
        {
            "id": ngo.id,
            "name": ngo.name,
            "city": ngo.city,
            "address": address or "",
            "about": about or "",
            "photo": f"/uploads/{image}" if image else None,
        }
        for ngo, address, about, image in rows
    ]