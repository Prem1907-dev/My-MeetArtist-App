from pydantic import BaseModel, EmailStr, Field

class ForgotPasswordRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=8, max_length=15)
    otp: str