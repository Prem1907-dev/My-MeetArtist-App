from typing import Optional

from beanie import PydanticObjectId
from pydantic import BaseModel, EmailStr


class FollowArtistsRequest(BaseModel):
    artist_ids: list[PydanticObjectId]
    user_id: PydanticObjectId