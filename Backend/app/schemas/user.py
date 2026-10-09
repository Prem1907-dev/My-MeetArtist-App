from typing import Optional

from pydantic import BaseModel, EmailStr


class UserCreate(BaseModel):
    name: str
    profession: str
    email: EmailStr
    contact_no: int
    address: str
    password: str

class UserUpdate(BaseModel):
    name: str
    profession: str
    email: EmailStr
    contact_no: int
    address: str
    password: Optional[str] = str | None
    profile: Optional[str] = str | None
    isPasswordChange: Optional[bool] = False