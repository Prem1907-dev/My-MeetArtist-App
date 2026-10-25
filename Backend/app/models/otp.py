from beanie import Document
from pydantic import EmailStr
from datetime import datetime


class OtpDetails(Document):
    otp: str | None = None
    otp_expiry: datetime
    email: EmailStr | None = None

    class Settings:
        name = "otp_details"