from datetime import datetime, timezone

from beanie import Document, PydanticObjectId
from pydantic import Field
from pymongo import ASCENDING, IndexModel


class ArtistConnection(Document):

    user_id: PydanticObjectId
    artist_id: PydanticObjectId

    created_at: datetime = Field(
        default_factory=lambda: datetime.now(timezone.utc)
    )

    class Settings:
        name = "user_artist_connections"

        indexes = [
            IndexModel(
                [
                    ("user_id", ASCENDING),
                    ("artist_id", ASCENDING)
                ],
                unique=True
            )
        ]