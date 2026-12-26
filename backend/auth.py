import os
from datetime import datetime, timedelta, timezone

import bcrypt
import jwt
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, EmailStr, Field
from sqlalchemy.orm import Session
from typing import Literal

from database import get_db
from models import User

from donations import current_user

router = APIRouter(prefix="/auth", tags=["auth"])


class SignupData(BaseModel):
    name: str = Field(min_length=1, max_length=100)
    email: EmailStr
    password: str = Field(min_length=6)
    role: Literal["Donor", "NGO", "Volunteer"] = "Donor"


class LoginData(BaseModel):
    email: EmailStr
    password: str


def token_response(user: User):
    payload = {"sub": str(user.id), "role": user.role,
               "exp": datetime.now(timezone.utc) + timedelta(days=7)}
    token = jwt.encode(payload, os.environ["SECRET_KEY"], algorithm="HS256")
    return {"token": token, "name": user.name, "role": user.role}


@router.post("/signup")
def signup(data: SignupData, db: Session = Depends(get_db)):
    email = data.email.lower()
    if len(data.password.encode()) > 72:
        raise HTTPException(400, "Password is too long")
    if db.query(User).filter(User.email == email).first():
        raise HTTPException(400, "Email already registered")
    hashed = bcrypt.hashpw(data.password.encode(), bcrypt.gensalt()).decode()
    user = User(name=data.name, email=email, password_hash=hashed, role=data.role)
    db.add(user)
    db.commit()
    db.refresh(user)
    return token_response(user)


@router.post("/login")
def login(data: LoginData, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == data.email.lower()).first()
    password = data.password.encode()
    if not user or len(password) > 72 or not bcrypt.checkpw(password, user.password_hash.encode()):
        raise HTTPException(401, "Wrong email or password")
    return token_response(user)



class RoleData(BaseModel):
    role: Literal["Donor", "NGO", "Volunteer"]


@router.post("/role")
def change_role(data: RoleData, payload=Depends(current_user), db: Session = Depends(get_db)):
    user = db.get(User, int(payload["sub"]))
    if not user:
        raise HTTPException(401, "Please login again")
    user.role = data.role
    db.commit()
    return token_response(user)