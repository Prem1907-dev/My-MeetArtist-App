from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from app.routes.event_pass_requests import eventpass
from app.routes.email import email
from app.routes.user import user
from app.routes.event import event
from app.routes.artist import artist
from app.routes.authentication import auth
from contextlib import asynccontextmanager
from app.config.db import init_db

@asynccontextmanager
async def lifespan(app: FastAPI):
    await init_db()
    print("Connected to MongoDB successfully!")
    yield

app = FastAPI(lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:4200"],  # Angular default port
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.mount(
    "/uploads",
    StaticFiles(directory="uploads"),
    name="uploads"
)

app.include_router(artist)
app.include_router(event)
app.include_router(user)
app.include_router(email)
app.include_router(auth)
app.include_router(eventpass)
