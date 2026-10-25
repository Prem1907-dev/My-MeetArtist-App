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
    user_email: str | None = None,
    event: EventCreate | None = None,
    artist: ArtistCreate | None = None,
    otp: str | None = None,
    forgot_pass_req: bool = False
):

    message = MIMEMultipart("alternative")

    if forgot_pass_req:
      msg = f"Password reset request"
    else:
      msg = f"Contact Details - {event.title}"

    message["Subject"] = msg
    message["From"] = EMAIL_USERNAME
    message["To"] = user_email

    if forgot_pass_req:
        html_body = f"""
        <!DOCTYPE html>
        <html lang="en">
        <head>
          <meta charset="UTF-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>Reset Your Password</title>
          <style>
            @media (prefers-color-scheme: dark) {{
              .email-bg {{ background-color: #121212 !important; }}
              .content-card {{ background-color: #1e1e1e !important; }}
              .text-primary {{ color: #ffffff !important; }}
              .text-secondary {{ color: #aaaaaa !important; }}
            }}
          </style>
        </head>
        <body class="email-bg" style="margin: 0; padding: 0; width: 100%; background-color: #f4f6f8; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;">
          <table width="100%" border="0" cellpadding="0" cellspacing="0" class="email-bg" style="background-color: #f4f6f8; padding: 40px 20px;">
            <tr>
              <td align="center">
                
                <table width="100%" max-width="570" border="0" cellpadding="0" cellspacing="0" class="content-card" style="max-width: 570px; background-color: #ffffff; border-radius: 8px; border: 1px solid #e8e8e8; box-shadow: 0 4px 6px rgba(0, 0, 0, 0.05); overflow: hidden;">
                  <tr>
                    <td style="padding: 40px; text-align: left;">
                      <h1 class="text-primary" style="font-size: 22px; font-weight: 700; color: #1a1a1a; margin-top: 0; margin-bottom: 16px;">
                        Password Reset Request
                      </h1>
                      <p class="text-secondary" style="font-size: 16px; line-height: 24px; color: #515458; margin-top: 0; margin-bottom: 24px;">
                        Hello,
                      </p>
                      <p class="text-secondary" style="font-size: 16px; line-height: 24px; color: #515458; margin-top: 0; margin-bottom: 24px;">
                        We received a request to reset the password for your MeetArtist account. Below OTP is valid for the next 10 minutes.
                      </p>

                      <table border="0" cellpadding="0" cellspacing="0" width="100%" style="margin-bottom: 28px;">
                        <tr>
                          <td align="center">
                            <table border="0" cellpadding="0" cellspacing="0">
                              <tr>
                                <td align="center" style="border-radius: 6px; background-color: #3869d4;">
                                  <strong style="display: inline-block; padding: 14px 30px; font-size: 16px; font-weight: 600; color: #ffffff; text-decoration: none; border-radius: 6px; border: 1px solid #3869d4;">
                                    {otp}
                                  </strong>
                                </td>
                              </tr>
                            </table>
                          </td>
                        </tr>
                      </table>

                      <p class="text-secondary" style="font-size: 14px; line-height: 22px; color: #74787e; margin-top: 0; margin-bottom: 24px; border-top: 1px solid #e8e8e8; padding-top: 24px;">
                        <strong>Didn't make this request?</strong> If you didn't request a password change, you can safely ignore this email. Your password will remain unchanged.
                      </p>

                    </td>
                  </tr>
                </table>

                <table width="100%" max-width="570" border="0" cellpadding="0" cellspacing="0" style="max-width: 570px; margin-top: 20px; text-align: center;">
                  <tr>
                    <td style="font-size: 12px; line-height: 18px; color: #aeaeae; padding: 0 20px;">
                      <p style="margin-top: 0; margin-bottom: 8px;">&copy; 2026 MeetArtist. All rights reserved.</p>
                    </td>
                  </tr>
                </table>

              </td>
            </tr>
          </table>
        </body>
        </html>
        """
    else: 
        html_body = f"""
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

    html = html_body
    await send_email(user_email, message, html)

async def send_email(user_email, message, html):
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