ENTITY_ARTIST = {"label": "artist", "value": "1"}
ENTITY_EVENT = {"label": "event", "value": "2"}
ENTITY_USER = {"label": "user", "value": "3"}

from pathlib import Path

def delete_image_file(file_path: str | None):

    if not file_path:
        return

    path = Path(file_path.lstrip("/"))

    if path.exists() and path.is_file():
        path.unlink()