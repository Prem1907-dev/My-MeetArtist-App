from datetime import datetime, timedelta, timezone
import secrets

from app.routes.email import send_contact_details_email
from app.models.artist import Artist
from app.models.user import User
from app.schemas.entity import ENTITY_ARTIST
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, EmailStr
from pwdlib import PasswordHash
from app.schemas.forgot_password_req import ForgotPasswordRequest
from app.models.otp import OtpDetails

auth = APIRouter(prefix="/api")

password_hash = PasswordHash.recommended()

class LoginRequest(BaseModel):
    email: str
    password: str

class OTPRequest(BaseModel):
    email: EmailStr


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
    if not password_hash.verify(
        data.password,
        entityDetails.password
    ):
        raise HTTPException(
            status_code=401,
            detail="Invalid email or password"
        )

    # 5. Remove sensitive field from response
    user_data = entityDetails.model_dump(
        exclude={"password"}
    )
    user_data["id"] = str(entityDetails.id)

    return user_data

@auth.post("/forgot-password/{entity}/send-otp")
async def reset_forgot_password(entity: str, data: OTPRequest):
    email = data.email
    if int(entity) == int(ENTITY_ARTIST["value"]):
        entityDetails = await Artist.find_one(
            Artist.email == email
        )
    else:
        entityDetails = await User.find_one(
            User.email == email
        )

    if not entityDetails:
        raise HTTPException(
            status_code=404,
            detail="Account not found"
        )

    otp = f"{secrets.randbelow(1_000_000):06d}"
    otp_expiry = datetime.now(timezone.utc) + timedelta(minutes=10)

    otp_record = await OtpDetails.find_one(
        OtpDetails.email == data.email
    )
    if otp_record:
        expiry = otp_record.otp_expiry

        # Make the datetime timezone-aware if it is naive
        if expiry.tzinfo is None:
            expiry = expiry.replace(tzinfo=timezone.utc)

        if expiry > datetime.now(timezone.utc):
            raise HTTPException(
                status_code=409,
                detail="OTP already sent please wait untill it's expired"
            )

        await otp_record.delete()
        otp_record.otp = otp
        otp_record.otp_expiry = otp_expiry
        await otp_record.save()
    else:
        await OtpDetails(
            email=email,
            otp=otp,
            otp_expiry=otp_expiry
        ).insert()

    await send_contact_details_email(entityDetails.email, None, None, otp, True)

    return {
        "message": "OTP has been sent to your registered email Id"
    }

@auth.post("/forgot-password/{entity}/verify-otp")
async def verify_forgot_password(entity: str, data: ForgotPasswordRequest):
    otp_record = await OtpDetails.find_one(
        OtpDetails.email == data.email
    )
    expiry = otp_record.otp_expiry

    # Make the datetime timezone-aware if it is naive
    if expiry.tzinfo is None:
        expiry = expiry.replace(tzinfo=timezone.utc)
    if (
        not otp_record
        or int(otp_record.otp) != int(data.otp)
        or expiry <= datetime.now(timezone.utc)
    ):
        raise HTTPException(
            status_code=400,
            detail="Invalid or expired OTP"
        )

    hashed_password = password_hash.hash(data.password)
    if int(entity) == int(ENTITY_ARTIST["value"]):
        entityDetails = await Artist.find_one(
            Artist.email == data.email
        )
    else:
        entityDetails = await User.find_one(
            User.email == data.email
        )

    await entityDetails.update({
        "$set": {
            "password": hashed_password
        }
    })

    if otp_record:
        await otp_record.delete()

    return {
        "message": "Password reset successfully"
    }