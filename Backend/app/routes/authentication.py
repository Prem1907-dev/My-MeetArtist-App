from app.models.artist import Artist
from app.models.user import User
from app.schemas.entity import ENTITY_ARTIST
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from pwdlib import PasswordHash

auth = APIRouter(prefix="/api")

password_hash = PasswordHash.recommended()

class LoginRequest(BaseModel):
    email: str
    password: str


@auth.post("/login/{entity}")
async def verify_login_request(entity: str, data: LoginRequest):
    if int(entity) == int(ENTITY_ARTIST["value"]):
        entityDetails = await Artist.find_one(
            Artist.email == data.email
        )
    else:
        entityDetails = await User.find_one(
            User.email == data.email
        )

    # 2. User doesn't exist
    if not entityDetails:
        raise HTTPException(
            status_code=401,
            detail="Invalid email or password"
        )

    # 3. Verify password
    # if not password_hash.verify(
    #     data.password,
    #     entityDetails.password
    # ):
    #     raise HTTPException(
    #         status_code=401,
    #         detail="Invalid email or password"
    #     )

    # 5. Remove sensitive field from response
    user_data = entityDetails.model_dump(
        exclude={"password"}
    )
    user_data["id"] = str(entityDetails.id)

    return user_data
