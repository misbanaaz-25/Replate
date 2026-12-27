from typing import Literal

from fastapi import APIRouter, Depends
from pydantic import BaseModel, Field
from sqlalchemy import func
from sqlalchemy.orm import Session

from database import get_db
from donations import current_user
from models import Payment

router = APIRouter(prefix="/payments", tags=["payments"])


class PaymentData(BaseModel):
    amount: int = Field(ge=10, le=5000)
    method: Literal["UPI", "Card", "Wallet"]


@router.post("")
def pay(data: PaymentData, user=Depends(current_user), db: Session = Depends(get_db)):
    payment = Payment(user_id=int(user["sub"]), **data.model_dump())
    db.add(payment)
    db.commit()
    db.refresh(payment)
    return payment


@router.get("/total")
def total(user=Depends(current_user), db: Session = Depends(get_db)):
    mine = db.query(func.sum(Payment.amount)).filter(Payment.user_id == int(user["sub"])).scalar()
    return {"total": int(mine or 0)}