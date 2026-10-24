from datetime import datetime, timezone

from beanie import PydanticObjectId
from fastapi import APIRouter, HTTPException
from app.models.user_artist_connection import ArtistConnection
from app.models.artist import Artist
from app.models.event import Event
from app.schemas.event import EventCreate
from app.schemas.entity import delete_image_file

event = APIRouter(prefix="/api", tags=["Events"])

@event.get("/events/all")
async def get_all_events():
    events = await Event.find().to_list()
    artists = await Artist.find().to_list()

    artist_map = {artist.id: artist.name for artist in artists}

    for item in events:
        artist_id = getattr(item, "artist_id", None)
        # .get() prevents crashes if a user_id is missing from the first array
        item.artist_name = artist_map.get(artist_id, "Unknown User")

    return events

@event.get("/events/{current_artist_id}")
async def getArtistEvents(current_artist_id):
    artist = await Artist.get(current_artist_id)
    if artist is None:
        raise HTTPException(
            status_code= 404,
            detail="we couldn't fetch the events for this account"
        )
    events = await Event.find(
        Event.artist_id == artist.id
    ).sort(
        -Event.postedDate
    ).to_list()

    return events

@event.post("/events/{current_artist_id}")
async def postArtistEvents(event: EventCreate, current_artist_id: PydanticObjectId):
    artist = await Artist.find_one(Artist.id == current_artist_id)
    new_event = Event(**event.model_dump(), artist_id = artist.id)
    new_event.artist_name = artist.name
    await new_event.insert()
    return new_event

@event.put("/event/{current_artist_id}/{event_id}")
async def updateArtistEvent(event_id: PydanticObjectId, current_artist_id: PydanticObjectId, req_body: EventCreate):
    event = await Event.find_one(
        Event.id == event_id,
        Event.artist_id == current_artist_id,
    )
    if event is None:
        raise HTTPException(
            status_code= 404,
            detail= "Event not found"
        )
    
    if event.image and event.image != req_body.image:
        delete_image_file(event.image)

    update_data = req_body.model_dump()
    update_data['updatedDate'] = datetime.now(timezone.utc)
    await event.set(update_data)
    return {
        "isUpdated": True,
        "data": event
    }

@event.delete("/event/{current_artist_id}/{event_id}")
async def deleteArtistEvent(event_id: PydanticObjectId, current_artist_id: PydanticObjectId):
    event = await Event.find_one(
        Event.id == event_id,
        Event.artist_id == current_artist_id,
    )
    if event is None:
        raise HTTPException(
            status_code= 404,
            detail= "Event not found"
        )
    if event.image:
        delete_image_file(event.image)
    await event.delete()
    return {
        "isDeleted": True,
        "Message": "Event deleted successfully"
    }

@event.get("/events/feed/{current_user_id}")
async def get_events_from_selected_artists(
    current_user_id: PydanticObjectId
):  
    connections = await ArtistConnection.find(
        ArtistConnection.user_id == current_user_id
    ).to_list()

    artist_ids = [connection.artist_id for connection in connections]

    if not artist_ids:
        return []

    events = await Event.find(
        {"artist_id": {"$in": artist_ids}}
    ).sort(
        -Event.postedDate
    ).to_list()

    # artists = await Artist.find().to_list()
    # artist_map = {artist.id: artist.name for artist in artists}
    # for item in events:
    #     artist_id = getattr(item, "artist_id", None)
    #     # .get() prevents crashes if a user_id is missing from the first array
    #     item.artist_name = artist_map.get(artist_id, "Unknown User")
    #     print(item)

    return events

