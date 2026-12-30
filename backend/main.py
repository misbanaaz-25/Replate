from fastapi import FastAPI
from fastapi.staticfiles import StaticFiles

import models
from auth import router as auth_router
from database import engine
from donations import router as donations_router
from profile import UPLOADS, router as profile_router
from payments import router as payments_router

models.Base.metadata.create_all(bind=engine)

app = FastAPI(title="RePlate API")
app.include_router(auth_router)
app.include_router(donations_router)
app.include_router(payments_router)
app.include_router(profile_router)
app.mount("/uploads", StaticFiles(directory=UPLOADS), name="uploads")


@app.get("/")
def home():
    return {"message": "RePlate API is running"}