from beanie import init_beanie
from motor.motor_asyncio import AsyncIOMotorClient
from app.models.event_pass_requests import EventPassRequest
from app.models.user_artist_connection import ArtistConnection
from app.models.artist import Artist
from app.models.event import Event
from app.models.user import User
from app.models.otp import OtpDetails
from app.config.settings import MONGO_URI, DATABASE_NAME

MONGO_URI = MONGO_URI
DATABASE_NAME = DATABASE_NAME

async def init_db():

    client = AsyncIOMotorClient(MONGO_URI)

    database = client.meetartist

    await init_beanie(
        database=database,
        document_models=[Artist, Event, User, ArtistConnection, EventPassRequest, OtpDetails]
    )