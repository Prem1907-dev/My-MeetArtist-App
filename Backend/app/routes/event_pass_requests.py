
from datetime import datetime, timezone
from io import BytesIO
from uuid import uuid4

from fastapi import APIRouter, HTTPException, Query
from fastapi.responses import StreamingResponse
from pydantic import BaseModel
from beanie import PydanticObjectId
from pymongo.errors import DuplicateKeyError

from reportlab.lib.pagesizes import A4
from reportlab.pdfgen import canvas

from app.models.event import Event
from app.models.event_pass_requests import (
    EventPassRequest,
    PassRequestStatus,
)
from app.models.user import User
from app.models.artist import Artist

eventpass = APIRouter(prefix="/api", tags=["Event Passes"])


class CreatePassRequest(BaseModel):
    user_id: PydanticObjectId
    event_id: PydanticObjectId


class DecidePassRequest(BaseModel):
    artist_id: PydanticObjectId


def parse_object_id(value: str, field_name: str):
    try:
        return PydanticObjectId(value)
    except Exception:
        raise HTTPException(
            status_code=400,
            detail=f"Invalid {field_name}",
        )


# USER: submit a pass request
@eventpass.post("/request", status_code=201)
async def request_event_pass(data: CreatePassRequest):
    user = await User.get(data.user_id)
    if not user:
        raise HTTPException(404, "User not found")

    event = await Event.get(data.event_id)
    if not event:
        raise HTTPException(404, "Event not found")

    if not event.artist_id:
        raise HTTPException(400, "Event has no assigned artist")

    # Validate that the artist exists.
    artist = await Artist.get(event.artist_id)
    if not artist:
        raise HTTPException(404, "Event artist not found")

    # Check for an existing request.
    existing = await EventPassRequest.find_one(
        EventPassRequest.user_id == data.user_id,
        EventPassRequest.event_id == data.event_id,
    )

    if existing:
        return {
            "message": "You have already requested a pass for this event",
            "request_id": str(existing.id),
            "status": existing.status.value,
        }

    pass_request = EventPassRequest(
        user_id=data.user_id,
        event_id=data.event_id,
        artist_id=event.artist_id,
    )

    try:
        await pass_request.insert()
    except DuplicateKeyError:
        # Handles simultaneous duplicate submissions.
        existing = await EventPassRequest.find_one(
            EventPassRequest.user_id == data.user_id,
            EventPassRequest.event_id == data.event_id,
        )
        if existing:
            return {
                "message": "Request already exists",
                "request_id": str(existing.id),
                "status": existing.status.value,
            }
        raise HTTPException(409, "Duplicate request")

    return {
        "message": "Pass request sent successfully",
        "request_id": str(pass_request.id),
        "status": pass_request.status.value,
    }


# USER: retrieve statuses for event cards
@eventpass.get("/my-requests")
async def get_my_pass_requests(
    user_id: PydanticObjectId = Query(...),
):
    requests = await EventPassRequest.find(
        EventPassRequest.user_id == user_id
    ).to_list()

    return [
        {
            "id": str(item.id),
            "event_id": str(item.event_id),
            "status": item.status.value,
            "pass_number": item.pass_number,
            "downloaded": item.downloaded
        }
        for item in requests
    ]


# ARTIST: view requests for events owned by the artist
@eventpass.get("/artist-requests")
async def get_artist_pass_requests(
    artist_id: PydanticObjectId = Query(...),
    status: PassRequestStatus | None = Query(default=None),
):
    query = EventPassRequest.find(
        EventPassRequest.artist_id == artist_id
    )

    if status is not None:
        query = query.find(
            EventPassRequest.status == status
        )

    requests = await query.to_list()
    results = []

    for item in requests:
        event = await Event.get(item.event_id)
        user = await User.get(item.user_id)

        results.append({
            "id": str(item.id),
            "event_id": str(item.event_id),
            "event_title": event.title if event else "Deleted event",
            "user_id": str(item.user_id),
            "user_name": getattr(user, "name", None) if user else None,
            "user_profession": getattr(user, "profession", None) if user else None,
            "status": item.status.value,
            "requested_at": item.requested_at.isoformat(),
            "decided_at": None if item.decided_at == None else item.decided_at.isoformat()
        })

    return results


# ARTIST: approve or reject a request
@eventpass.put("/{request_id}/decision")
async def decide_pass_request(
    request_id: str,
    data: DecidePassRequest,
    decision: PassRequestStatus = Query(...),
):
    if decision not in (
        PassRequestStatus.APPROVED,
        PassRequestStatus.REJECTED,
    ):
        raise HTTPException(
            400,
            "Decision must be approved or rejected",
        )

    request_id_obj = parse_object_id(request_id, "request ID")
    pass_request = await EventPassRequest.get(request_id_obj)

    if not pass_request:
        raise HTTPException(404, "Pass request not found")

    # Verify the requested event still belongs to this artist.
    event = await Event.get(pass_request.event_id)
    if not event:
        raise HTTPException(404, "Event not found")

    if (
        event.artist_id != data.artist_id
        or pass_request.artist_id != data.artist_id
    ):
        raise HTTPException(
            403,
            "You cannot manage requests for this event",
        )

    if pass_request.status != PassRequestStatus.PENDING:
        raise HTTPException(
            409,
            f"Request has already been {pass_request.status.value}",
        )

    pass_request.status = decision
    pass_request.decided_at = datetime.now(timezone.utc)

    if decision == PassRequestStatus.APPROVED:
        pass_request.pass_number = f"MA-{uuid4().hex[:12].upper()}"

    await pass_request.save()

    return {
        "message": f"Request {decision.value}",
        "request_id": str(pass_request.id),
        "status": pass_request.status.value,
        "pass_number": pass_request.pass_number,
    }


@eventpass.get("/{request_id}/download")
async def download_event_pass(
    request_id: str,
    user_id: PydanticObjectId = Query(...),
):
    request_id_obj = parse_object_id(request_id, "request ID")
    pass_request = await EventPassRequest.get(request_id_obj)

    if not pass_request:
        raise HTTPException(404, "Pass request not found")

    # A user can download only their own pass.
    if pass_request.user_id != user_id:
        raise HTTPException(403, "This pass does not belong to you")

    if pass_request.status != PassRequestStatus.APPROVED:
        raise HTTPException(
            403,
            "The artist has not approved this pass",
        )

    if not pass_request.pass_number:
        raise HTTPException(409, "Pass number is missing")

    event = await Event.get(pass_request.event_id)
    user = await User.get(pass_request.user_id)

    if not event or not user:
        raise HTTPException(404, "Event or user not found")

    # Generate the PDF in memory; no temporary file is needed.
    buffer = BytesIO()
    pdf = canvas.Canvas(buffer, pagesize=A4)
    width, height = A4

    pdf.setTitle(f"MeetArtist Event Pass - {pass_request.pass_number}")

    pdf.setFont("Helvetica-Bold", 22)
    pdf.drawCentredString(width / 2, height - 80, "MeetArtist")

    pdf.setFont("Helvetica-Bold", 18)
    pdf.drawCentredString(width / 2, height - 125, "EVENT PASS")

    pdf.line(60, height - 145, width - 60, height - 145)

    pdf.setFont("Helvetica", 12)
    pdf.drawString(70, height - 190, f"Event: {event.title}")
    pdf.drawString(
        70,
        height - 220,
        f"Pass holder: {getattr(user, 'name', 'Event attendee')}",
    )
    pdf.drawString(
        70,
        height - 250,
        f"Pass number: {pass_request.pass_number}",
    )
    pdf.drawString(
        70,
        height - 280,
        f"Event date: {event.dataAndTime}",
    )
    pdf.drawString(
        70,
        height - 325,
        "Status: APPROVED",
    )

    pdf.setFont("Helvetica-Oblique", 9)
    pdf.drawCentredString(
        width / 2,
        60,
        "Issued by MeetArtist. Keep this pass for event entry.",
    )

    pdf.showPage()
    pdf.save()

    buffer.seek(0)

    pass_request.downloaded = True
    
    return StreamingResponse(
        buffer,
        media_type="application/pdf",
        headers={
            "Content-Disposition": (
                f'attachment; filename="MeetArtist-{pass_request.pass_number}.pdf"'
            ),
            "Cache-Control": "no-store",
        },
    )