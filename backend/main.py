from fastapi import FastAPI
from fastapi.staticfiles import StaticFiles
from sqlalchemy import inspect, text
from chat import router as chat_router

import models
from auth import router as auth_router
from database import engine
from donations import router as donations_router
from profile import UPLOADS, router as profile_router
from payments import router as payments_router

models.Base.metadata.create_all(bind=engine)

# create_all does not add new columns to an existing table
if "diet" not in [c["name"] for c in inspect(engine).get_columns("donations")]:
    with engine.begin() as conn:
        conn.execute(text("ALTER TABLE donations ADD COLUMN diet VARCHAR(10)"))

app = FastAPI(title="RePlate API")
app.include_router(auth_router)
app.include_router(donations_router)
app.include_router(payments_router)
app.include_router(profile_router)
app.include_router(chat_router)
app.mount("/uploads", StaticFiles(directory=UPLOADS), name="uploads")


@app.get("/")
def home():
    return {"message": "RePlate API is running"}