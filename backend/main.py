from fastapi import FastAPI

import models
from auth import router as auth_router
from database import engine

models.Base.metadata.create_all(bind=engine)

app = FastAPI(title="RePlate API")
app.include_router(auth_router)


@app.get("/")
def home():
    return {"message": "RePlate API is running"}