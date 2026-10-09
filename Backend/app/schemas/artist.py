from typing import Optional

from pydantic import BaseModel, EmailStr

class ArtistCreate(BaseModel):
    name: str
    artForm: str
    email: EmailStr
    contact_no: int
    gender: int
    password: str

class ArtistUpdate(BaseModel):
    name: str
    artForm: str
    email: EmailStr
    contact_no: int
    gender: int
    password: Optional[str] = str | None
    profile: Optional[str] = str | None
    isPasswordChange: Optional[bool] = False