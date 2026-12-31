from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy import Column, DateTime, Integer, String, func, or_, and_
from sqlalchemy.orm import Session
from donations import notify

from database import Base, get_db
from donations import current_user
from models import User

router = APIRouter(prefix="/chat", tags=["chat"])


class Message(Base):
    __tablename__ = "messages"

    id = Column(Integer, primary_key=True)
    sender_id = Column(Integer, nullable=False, index=True)
    receiver_id = Column(Integer, nullable=False, index=True)
    text = Column(String(1000), nullable=False)
    created_at = Column(DateTime, server_default=func.now())


class MessageData(BaseModel):
    text: str = Field(min_length=1, max_length=1000)


def to_dict(message: Message, uid: int):
    return {"id": message.id, "text": message.text, "mine": message.sender_id == uid}


@router.get("")
def inbox(user=Depends(current_user), db: Session = Depends(get_db)):
    uid = int(user["sub"])
    messages = (
        db.query(Message)
        .filter(or_(Message.sender_id == uid, Message.receiver_id == uid))
        .order_by(Message.id.desc())
        .all()
    )
    latest = {}
    for m in messages:
        other = m.receiver_id if m.sender_id == uid else m.sender_id
        latest.setdefault(other, m.text)
    names = {u.id: u.name for u in db.query(User).filter(User.id.in_(latest))}
    return [{"id": other, "name": names.get(other, ""), "last": text} for other, text in latest.items()]


@router.get("/{other_id}")
def conversation(other_id: int, user=Depends(current_user), db: Session = Depends(get_db)):
    uid = int(user["sub"])
    messages = (
        db.query(Message)
        .filter(or_(
            and_(Message.sender_id == uid, Message.receiver_id == other_id),
            and_(Message.sender_id == other_id, Message.receiver_id == uid),
        ))
        .order_by(Message.id)
        .all()
    )
    return [to_dict(m, uid) for m in messages]


@router.post("/{other_id}")
def send(other_id: int, data: MessageData, user=Depends(current_user), db: Session = Depends(get_db)):
    uid = int(user["sub"])
    text = data.text.strip()
    if not text:
        raise HTTPException(400, "Message is empty")
    if other_id == uid or not db.get(User, other_id):
        raise HTTPException(404, "User not found")
    message = Message(sender_id=uid, receiver_id=other_id, text=text)
    db.add(message)
    db.commit()
    db.refresh(message)
    notify(db, other_id, "Naya message aaya hai")
    return to_dict(message, uid)