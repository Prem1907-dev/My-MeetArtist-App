from pathlib import Path

UPLOAD_DIR = Path("uploads").resolve()


def delete_uploaded_file(file_path: str | None):
    if not file_path:
        return

    try:
        # Support Windows and Linux path separators
        normalized_path = str(file_path).replace("\\", "/")
        path = Path(normalized_path)

        if not path.is_absolute():
            path = Path.cwd() / path

        path = path.resolve()

        # Ensure the file belongs to the uploads directory
        if path.is_relative_to(UPLOAD_DIR) and path.is_file():
            path.unlink()

    except OSError as error:
        print(f"File cleanup failed for {file_path}: {error}")