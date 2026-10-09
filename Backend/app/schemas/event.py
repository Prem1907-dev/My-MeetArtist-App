from pydantic import BaseModel

class EventCreate(BaseModel):
    title: str
    description: str
    image: str
    dataAndTime: str

