import smtplib
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart

from beanie import PydanticObjectId
from fastapi import APIRouter, HTTPException

from app.models.user_artist_connection import ArtistConnection
from app.models.artist import Artist
from app.models.user import User
from app.models.event import Event
from app.schemas.event import EventCreate
from app.schemas.artist import ArtistCreate
from app.config.settings import (
    EMAIL_USERNAME,
    EMAIL_PASSWORD
)

email = APIRouter(prefix="/api")

@email.post("/events/{event_id}/contact-details/{user_id}")
async def send_event_contact_details(
    event_id: PydanticObjectId,
    user_id: PydanticObjectId
):
    event = await Event.get(event_id)
    current_user = await User.get(user_id)

    if not event:
        raise HTTPException(
            status_code=404,
            detail="Event not found"
        )

    # Get artist
    artist = await Artist.get(event.artist_id)

    if not artist:
        raise HTTPException(
            status_code=404,
            detail="Artist not found"
        )

    connection = await ArtistConnection.find_one(
        ArtistConnection.user_id == current_user.id,
        ArtistConnection.artist_id == event.artist_id
    )

    if not connection:
        raise HTTPException(
            status_code=403,
            detail="You are not connected with this artist."
        )

    # Send email
    await send_contact_details_email(
        user_email=current_user.email,
        event=event,
        artist=artist
    )

    return {
        "message": "Contact details have been sent to your registered email."
    }

async def send_contact_details_email(
    user_email: str,
    event: EventCreate,
    artist: ArtistCreate
):

    message = MIMEMultipart("alternative")

    message["Subject"] = f"Contact Details - {event.title}"
    message["From"] = EMAIL_USERNAME
    message["To"] = user_email

    html = f"""
    <html>
        <body>

            <h2>MeetArtist - Contact Details</h2>

            <h3>Your selected event: {event.title}</h3>

            <p>
                Here are the contact details of the artist.
            </p>

            <hr>

            <p>
                <strong>Artist:</strong> {artist.name}
            </p>

            <p>
                <strong>Email:</strong> {artist.email}
            </p>

            <p>
                <strong>Phone:</strong> {artist.contact_no}
            </p>

        </body>
    </html>
    """

    message.attach(MIMEText(html, "html"))

    with smtplib.SMTP("smtp.gmail.com", 587) as server:

        server.starttls()

        server.login(
            EMAIL_USERNAME,
            EMAIL_PASSWORD
        )

        server.sendmail(
            EMAIL_USERNAME,
            user_email,
            message.as_string()
        )