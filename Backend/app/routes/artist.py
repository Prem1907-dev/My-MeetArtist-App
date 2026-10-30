import os
import uuid

from beanie import PydanticObjectId
from fastapi import APIRouter, HTTPException, UploadFile
from app.models.event import Event
from app.models.event_pass_requests import EventPassRequest
from app.models.user import User
from app.models.user_artist_connection import ArtistConnection
from app.schemas.user_artist_connection import FollowArtistsRequest
from app.schemas.artist import ArtistCreate, ArtistUpdate
from app.models.artist import Artist
from app.schemas.entity import ENTITY_ARTIST, ENTITY_EVENT, delete_image_file
from pwdlib import PasswordHash
from app.file_cleanup import delete_uploaded_file

artist = APIRouter(prefix="/api", tags=["Artist"])

password_hash = PasswordHash.recommended()

UPLOAD_FOLDER = "uploads"

os.makedirs(
    UPLOAD_FOLDER+"/artists",
    exist_ok=True
)
os.makedirs(
    UPLOAD_FOLDER+"/users",
    exist_ok=True
)
os.makedirs(
    UPLOAD_FOLDER+"/events",
    exist_ok=True
)

@artist.get("/artists")
async def getArtistDetails():
    artists = await Artist.find_all().to_list()
    
    # Dump each object while excluding the password key
    cleaned_artists = []
    for a in artists:
        data = a.model_dump(exclude={"password"})
        data["_id"] = str(a.id)  # Prevents the id: {} bug
        cleaned_artists.append(data)
        
    return cleaned_artists

@artist.post("/newartist")
async def createNewArtist(artist: ArtistCreate):
    existing_artist = await Artist.find_one(
        Artist.email == artist.email
    )
    member_email_exist = await User.find_one(
        User.email == artist.email
    )
    if existing_artist:
        raise HTTPException(
            status_code=409,
            detail="Artist account already exists"
        )
    if member_email_exist:
        raise HTTPException(
            status_code=409,
            detail="Please use different email as this account has already been registered as member account"
        )
    
    hashed_password = password_hash.hash(artist.password)
    artist.password = hashed_password
    new_artist = Artist(**artist.model_dump())
    await new_artist.insert()
    artist_data = new_artist.model_dump(exclude = {"password"})
    artist_data["_id"] = str(new_artist.id)
    return artist_data


@artist.delete("/artist/{artist_id}")
async def delete_artist(artist_id: str):

    if not PydanticObjectId.is_valid(artist_id):
        raise HTTPException(
            status_code=400,
            detail="Invalid artist ID"
        )

    artist = await Artist.get(PydanticObjectId(artist_id))

    if not artist:
        raise HTTPException(
            status_code=404,
            detail="Artist not found"
        )

    # Get all artist events before deleting them
    events = await Event.find(
        Event.artist_id == artist.id
    ).to_list()

    # Collect image paths before deleting documents
    files_to_delete = [artist.profile]

    files_to_delete.extend(
        event.image for event in events
    )

    # Delete associated pass requests
    await EventPassRequest.find(
        EventPassRequest.artist_id == artist.id
    ).delete()

    # Delete associated user-artist connections
    await ArtistConnection.find(
        ArtistConnection.artist_id == artist.id
    ).delete()

    # Delete associated events
    await Event.find(
        Event.artist_id == artist.id
    ).delete()

    # Delete artist
    await artist.delete()

    # Delete associated files from disk
    for file_path in files_to_delete:
        delete_uploaded_file(file_path)

    return {
        "message": "Your account and associated data deleted successfully"
    }

@artist.put("/artist/{artist_id}")
async def updateArtistDetails(artist_id: PydanticObjectId, req_body: ArtistUpdate):
    artist = await Artist.get(artist_id)

    if artist is None:
        raise HTTPException(
            status_code=404,
            detail="Artist not found"
        )
    if req_body.profile is not None and artist.profile and artist.profile != req_body.profile:
        delete_image_file(artist.profile)

    update_data = req_body.model_dump(
        exclude_unset=True,
        exclude={"password"}
    )

    await artist.set(update_data)

    artist_data = artist.model_dump(
        exclude={"password"}
    )
    artist_data["_id"] = str(artist.id)

    return artist_data

@artist.get("/artist/{id}")
async def getArtistDetailsById(id: PydanticObjectId):
    artist = await Artist.get(id);
    if artist is None:
        raise HTTPException(
            status_code=404,
            detail="Artist not found"
        )

    artist_data = artist.model_dump(exclude={"password"})
    artist_data["_id"] = str(artist.id) # Fixes the ObjectId {} issue
    return artist_data

@artist.post("/image/v1/uploads/{entity_type}")
async def saveImageToFile(file: UploadFile, entity_type):
    allowed = [
        "image/png",
        "image/jpeg",
        "image/webp"
    ]
    contents = await file.read()
    MAX_SIZE = 5 * 1024 * 1024  # 5 MB

    if file.content_type not in allowed:
        raise HTTPException(
            status_code=400,
            detail="Invalid image type"
        )
    if len(contents) > MAX_SIZE:
        raise HTTPException(
            status_code=400,
            detail="Image too large"
        )
    extension = file.filename.split(".")[-1]

    filename = f"{uuid.uuid4()}.{extension}"

    if int(entity_type) == int(ENTITY_ARTIST["value"]):
        folder = "artists"
    elif int(entity_type) == int(ENTITY_EVENT["value"]):
        folder = "events"  
    else:
        folder = "users"

    filepath = f"{UPLOAD_FOLDER}/{folder}/{filename}"

    with open(filepath, "wb") as buffer:
        buffer.write(contents)

    return {
        "filename": filename,
        "path": filepath
    }

@artist.put("/artists/connection")
async def follow_artists(
    data: FollowArtistsRequest
):

    user = await User.get(data.user_id)
    if user is None:
        raise HTTPException(
            status_code=404,
            detail="User not found"
        )

    # Remove duplicate IDs from request
    selected_artist_ids = list(set(data.artist_ids))

    # Get existing connections
    existing_connections = await ArtistConnection.find(
        ArtistConnection.user_id == data.user_id
    ).to_list()

    existing_artist_ids = {
        connection.artist_id
        for connection in existing_connections
    }

    selected_ids = set(selected_artist_ids)

    # Artists that need to be removed
    connections_to_delete = [
        connection
        for connection in existing_connections
        if connection.artist_id not in selected_ids
    ]

    # Artists that need to be added
    artist_ids_to_add = selected_ids - existing_artist_ids

    # Delete removed connections
    for connection in connections_to_delete:
        await connection.delete()

    # Add new connections
    new_connections = [
        ArtistConnection(
            user_id=data.user_id,
            artist_id=artist_id
        )
        for artist_id in artist_ids_to_add
    ]

    if new_connections:
        await ArtistConnection.insert_many(new_connections)

    # Mark onboarding as completed
    user.onboarding_completed = True
    await user.save()

    return {
        "message": "Artist connections updated successfully",
        "artist_ids": [
            str(artist_id)
            for artist_id in selected_ids
        ]
    }

@artist.get("/connections/my-artists/{current_user_id}")
async def get_my_connected_artists(
    current_user_id: PydanticObjectId
):

    connections = await ArtistConnection.find(
        ArtistConnection.user_id == current_user_id
    ).to_list()

    return [
        str(connection.artist_id)
        for connection in connections
    ]