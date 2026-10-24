from datetime import datetime, timezone
from enum import Enum

from beanie import Document, PydanticObjectId
from pydantic import Field
from pymongo import ASCENDING, IndexModel


class PassRequestStatus(str, Enum):
    PENDING = "pending"
    APPROVED = "approved"
    REJECTED = "rejected"


class EventPassRequest(Document):
    user_id: PydanticObjectId
    event_id: PydanticObjectId
    artist_id: PydanticObjectId

    status: PassRequestStatus = PassRequestStatus.PENDING

    requested_at: datetime = Field(
        default_factory=lambda: datetime.now(timezone.utc)
    )
    decided_at: datetime | None = None

    # Set only when the artist approves.
    pass_number: str | None = None
    downloaded: bool | None = None

    class Settings:
        name = "event_pass_requests"
        indexes = [
            IndexModel(
                [
                    ("user_id", ASCENDING),
                    ("event_id", ASCENDING),
                ],
                unique=True,
                name="unique_user_event_pass_request",
            ),
            IndexModel(
                [
                    ("artist_id", ASCENDING),
                    ("status", ASCENDING),
                ],
                name="artist_pass_requests_status",
            ),
        ]