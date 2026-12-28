import hashlib
import hmac
import os

import httpx
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy import func
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from database import get_db
from donations import current_user
from models import Payment

router = APIRouter(prefix="/payments", tags=["payments"])
ORDERS = "https://api.razorpay.com/v1/orders"


class OrderData(BaseModel):
    amount: int = Field(ge=10, le=5000)


class VerifyData(BaseModel):
    razorpay_order_id: str = Field(pattern=r"^order_[A-Za-z0-9]+$")
    razorpay_payment_id: str
    razorpay_signature: str = Field(pattern=r"^[a-f0-9]+$")


def razorpay(method: str, url: str, **kwargs):
    auth = (os.environ["RAZORPAY_KEY_ID"], os.environ["RAZORPAY_KEY_SECRET"])
    try:
        res = httpx.request(method, url, auth=auth, timeout=15, **kwargs)
        res.raise_for_status()
    except httpx.HTTPError:
        raise HTTPException(502, "Razorpay request failed, check your test keys")
    return res.json()


@router.post("/order")
def create_order(data: OrderData, user=Depends(current_user)):
    order = razorpay("POST", ORDERS, json={
        "amount": data.amount * 100, "currency": "INR", "notes": {"user_id": user["sub"]}})
    return {"order_id": order["id"], "amount": order["amount"], "key_id": os.environ["RAZORPAY_KEY_ID"]}


@router.post("/verify")
def verify(data: VerifyData, user=Depends(current_user), db: Session = Depends(get_db)):
    message = f"{data.razorpay_order_id}|{data.razorpay_payment_id}".encode()
    expected = hmac.new(os.environ["RAZORPAY_KEY_SECRET"].encode(), message, hashlib.sha256).hexdigest()
    if not hmac.compare_digest(expected, data.razorpay_signature):
        raise HTTPException(400, "Payment verification failed")
    order = razorpay("GET", f"{ORDERS}/{data.razorpay_order_id}")
    if order["notes"].get("user_id") != user["sub"]:
        raise HTTPException(403, "This order is not yours")
    payment = Payment(user_id=int(user["sub"]), amount=order["amount"] // 100,
                      method="Razorpay", order_id=order["id"])
    db.add(payment)
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(409, "Payment already recorded")
    return {"id": payment.id, "amount": payment.amount}


@router.get("/total")
def total(user=Depends(current_user), db: Session = Depends(get_db)):
    mine = db.query(func.sum(Payment.amount)).filter(Payment.user_id == int(user["sub"])).scalar()
    return {"total": int(mine or 0)}



from typing import Literal


class DemoData(BaseModel):
    amount: int = Field(ge=10, le=5000)
    method: Literal["UPI", "Card"]


@router.post("/demo")
def demo_pay(data: DemoData, user=Depends(current_user), db: Session = Depends(get_db)):
    payment = Payment(user_id=int(user["sub"]), amount=data.amount, method=data.method)
    db.add(payment)
    db.commit()
    db.refresh(payment)
    return {"id": payment.id, "amount": payment.amount, "method": payment.method}


from urllib.parse import parse_qs

from fastapi import Request
from fastapi.responses import HTMLResponse


def result_page(result: str):
    return HTMLResponse(
        f"<h2>Payment {result}</h2>"
        f"<script>window.ReactNativeWebView.postMessage('{result}')</script>"
    )


@router.post("/callback")
async def callback(request: Request, db: Session = Depends(get_db)):
    form = {k: v[0] for k, v in parse_qs((await request.body()).decode()).items()}
    order_id = form.get("razorpay_order_id", "")
    message = f"{order_id}|{form.get('razorpay_payment_id', '')}".encode()
    expected = hmac.new(os.environ["RAZORPAY_KEY_SECRET"].encode(), message, hashlib.sha256).hexdigest()
    signature = form.get("razorpay_signature", "")
    if not order_id or not hmac.compare_digest(expected.encode(), signature.encode()):
        return result_page("failed")
    order = razorpay("GET", f"{ORDERS}/{order_id}")
    db.add(Payment(user_id=int(order["notes"]["user_id"]), amount=order["amount"] // 100,
                   method="Razorpay", order_id=order_id))
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
    return result_page("success")