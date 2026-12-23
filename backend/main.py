from fastapi import FastAPI

app = FastAPI(title="RePlate API")

@app.get("/")
def home():
    return {"message": "RePlate API is running"}