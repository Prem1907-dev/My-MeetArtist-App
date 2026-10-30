from beanie import PydanticObjectId
from fastapi import APIRouter, HTTPException

from app.models.event_pass_requests import EventPassRequest
from app.models.otp import OtpDetails
from app.models.user_artist_connection import ArtistConnection
from app.models.artist import Artist
from app.schemas.entity import delete_image_file
from app.models.user import User
from app.schemas.user import UserCreate
from pwdlib import PasswordHash
from app.file_cleanup import delete_uploaded_file


user = APIRouter(prefix="/api", tags=["User"])

password_hash = PasswordHash.recommended()

@user.get("/users")
async def getUserDetails():
    users = await User.find_all().to_list()
    
    # Dump each object while excluding the password key
    cleaned_artists = []
    for a in users:
        data = a.model_dump(exclude={"password"})
        data["_id"] = str(a.id)  # Prevents the id: {} bug
        cleaned_artists.append(data)
        
    return cleaned_artists

@user.post("/newuser")
async def createNewUser(user: UserCreate):
    existing_user = await User.find_one(
        User.email == user.email
    )
    artist_email_exist = await Artist.find_one(
        Artist.email == user.email
    )
    if existing_user:
        raise HTTPException(
            status_code=409,
            detail="User account already exists"
        )
    if artist_email_exist:
        raise HTTPException(
            status_code=409,
            detail="Please use different email as this account has already been registered as artist account"
        )
    
    hashed_password = password_hash.hash(user.password)
    user.password = hashed_password
    new_user = User(**user.model_dump())
    await new_user.insert()
    user_data = new_user.model_dump(exclude = {"password"})
    user_data["_id"] = str(new_user.id)
    return user_data

@user.delete("/user/{user_id}")
async def delete_user(user_id: str):

    if not PydanticObjectId.is_valid(user_id):
        raise HTTPException(
            status_code=400,
            detail="Invalid user ID"
        )

    user = await User.get(PydanticObjectId(user_id))

    if not user:
        raise HTTPException(
            status_code=404,
            detail="User not found"
        )

    # Delete user-artist connections
    await ArtistConnection.find(
        ArtistConnection.user_id == user.id
    ).delete()

    # Delete user's event pass requests
    await EventPassRequest.find(
        EventPassRequest.user_id == user.id
    ).delete()

    # Delete password reset OTP records
    await OtpDetails.find(
        OtpDetails.email == user.email
    ).delete()

    # Keep profile path before deleting user
    profile_image = user.profile

    # Delete user document
    await user.delete()

    # Delete profile image
    delete_uploaded_file(profile_image)

    return {
        "message": "User and associated data deleted successfully"
    }

@user.put("/user/{user_id}")
async def updateUserDetails(user_id: PydanticObjectId, req_body: UserCreate):
    user = await User.get(user_id)

    if user is None:
        raise HTTPException(
            status_code=404,
            detail="user not found"
        )
    if req_body.profile is not None and user.profile and user.profile != req_body.profile:
        delete_image_file(user.profile)

    update_data = req_body.model_dump(
        exclude_unset=True,
        exclude={"password"}
    )

    await user.set(update_data)

    user_data = user.model_dump(exclude={"password"})
    user_data["_id"] = str(user.id) # Fixes the ObjectId {} issue
    return user_data

@user.get("/user/{id}")
async def getUserDetailsById(id: PydanticObjectId):
    user = await User.get(id);
    if user is None:
        raise HTTPException(
            status_code=404,
            detail="user not found"
        )

    user_data = user.model_dump(exclude={"password"})
    user_data["_id"] = str(user.id) # Fixes the ObjectId {} issue
    return user_data

@user.get("/all-artists")
async def getAllArtistsList():
    artists = await Artist.find_all().to_list()
    if artists is None:
        raise HTTPException(
            detail="artists not available",
            status_code=404
        )
    
    # Dump each object while excluding the password key
    cleaned_artists = []
    for a in artists:
        data = a.model_dump(exclude={"password", "contact_no", "email", "profile"})
        data["_id"] = str(a.id)  # Prevents the id: {} bug
        cleaned_artists.append(data)
        
    return cleaned_artists