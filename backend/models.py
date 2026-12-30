from sqlalchemy import Column, Integer, String, Date, DateTime, Double, func
from database import Base


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True)
    name = Column(String(100), nullable=False)
    email = Column(String(255), unique=True, nullable=False, index=True)
    password_hash = Column(String(255), nullable=False)
    role = Column(String(20), nullable=False, default="Donor")
    city = Column(String(80))
    latitude = Column(Double)
    longitude = Column(Double)
    created_at = Column(DateTime, server_default=func.now())


class Donation(Base):
    __tablename__ = "donations"

    id = Column(Integer, primary_key=True)
    donor_id = Column(Integer, nullable=False, index=True)
    food_name = Column(String(150), nullable=False)
    quantity = Column(String(50), nullable=False)
    diet = Column(String(10))
    pickup_address = Column(String(255), nullable=False)
    city = Column(String(80))
    pickup_date = Column(Date)
    ngo_id = Column(Integer)
    latitude = Column(Double)
    longitude = Column(Double)
    status = Column(String(20), nullable=False, default="available")
    created_at = Column(DateTime, server_default=func.now())



class Payment(Base):
    __tablename__ = "payments"

    id = Column(Integer, primary_key=True)
    user_id = Column(Integer, nullable=False, index=True)
    amount = Column(Integer, nullable=False)
    method = Column(String(20), nullable=False)
    order_id = Column(String(40), unique=True)
    status = Column(String(20), nullable=False, default="success")
    created_at = Column(DateTime, server_default=func.now())