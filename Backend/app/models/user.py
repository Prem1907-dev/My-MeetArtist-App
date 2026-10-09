from typing import Optional

from pydantic import EmailStr
from beanie import Document

class User(Document):
    name: str
    profession: str
    email: EmailStr
    contact_no: int
    address: str
    password: str
    profile: Optional[str] = ""
    onboarding_completed: Optional[bool] = False
    
    class Settings:
        name = "users"