from datetime import datetime, timezone
from typing import Optional

from pydantic import EmailStr, Field
from beanie import Document

class Artist(Document):
    name: str
    artForm: str
    email: EmailStr
    contact_no: int
    gender: int
    password: str
    profile: Optional[str] = "",
    createdOn: Optional[datetime] = Field(
        default_factory=lambda: datetime.now(timezone.utc)
    )

    class Settings:
        name = "artists"