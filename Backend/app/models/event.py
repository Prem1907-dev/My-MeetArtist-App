from datetime import datetime, timezone
from typing import Optional

from beanie import Document, PydanticObjectId
from pydantic import Field

class Event(Document):
    title: str
    description: str
    image: str
    dataAndTime: str
    postedDate: Optional[datetime] = Field(
        default_factory=lambda: datetime.now(timezone.utc)
    )
    updatedDate: Optional[datetime] = None

    artist_id: Optional[PydanticObjectId] = None
    artist_name: Optional[str] = None

    class Settings:
        name = "events"