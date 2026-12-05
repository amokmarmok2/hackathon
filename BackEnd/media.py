import hashlib
import io
import re
import secrets
from fastapi import APIRouter, File, HTTPException, UploadFile, status
from fastapi.responses import FileResponse
from PIL import Image

from config import settings
from DB import utc_now_iso

router = APIRouter(prefix="/api/media", tags=["Media Storage"])

ALLOWED_MIME = {
    "image/jpeg": ".jpg",
    "image/png": ".png",
    "image/webp": ".webp",
}

ALLOWED_PIL_FORMATS = {"JPEG": ".jpg", "PNG": ".png", "WEBP": ".webp"}


def _sanitize_stem(filename: str) -> str:
    stem = filename.rsplit(".", 1)[0] if "." in filename else filename
    clean = re.sub(r"[^a-zA-Z0-9_-]+", "_", stem).strip("_")
    return (clean or "photo")[:32]


@router.post("/upload", status_code=status.HTTP_201_CREATED)
async def upload_photo(file: UploadFile = File(...)):
    if file.content_type and file.content_type.lower() not in ALLOWED_MIME:
        raise HTTPException(
            status_code=400,
            detail="Недопустимый MIME-тип файла. Разрешены только JPEG, PNG, WebP.",
        )

    raw = await file.read()
    if not raw:
        raise HTTPException(status_code=400, detail="Пустой файл")
    if len(raw) > settings.MAX_UPLOAD_BYTES:
        raise HTTPException(
            status_code=413,
            detail=f"Файл превышает лимит {settings.MAX_UPLOAD_BYTES // (1024 * 1024)} МБ.",
        )

    # Проверка реальной сигнатуры изображения через Pillow (защита от поддельного MIME)
    try:
        img = Image.open(io.BytesIO(raw))
        img.verify()
        fmt = img.format
    except Exception:
        raise HTTPException(status_code=400, detail="Файл не является корректным изображением")

    if fmt not in ALLOWED_PIL_FORMATS:
        raise HTTPException(status_code=400, detail=f"Неподдерживаемый формат изображения: {fmt}")

    ext = ALLOWED_PIL_FORMATS[fmt]
    file_hash = hashlib.sha256(raw).hexdigest()
    safe_name = f"{_sanitize_stem(file.filename or 'photo')}_{secrets.token_hex(6)}{ext}"
    dest = settings.UPLOAD_DIR / safe_name
    dest.write_bytes(raw)

    return {
        "photo_path": f"/api/media/{safe_name}",
        "photo_hash": file_hash,
        "uploaded_at": utc_now_iso(),
        "size_bytes": len(raw),
    }


@router.get("/{filename}")
def serve_photo(filename: str):
    if not re.match(r"^[a-zA-Z0-9_.-]+$", filename):
        raise HTTPException(status_code=400, detail="Некорректное имя файла")
    target = (settings.UPLOAD_DIR / filename).resolve()
    if target.parent != settings.UPLOAD_DIR.resolve() or not target.is_file():
        raise HTTPException(status_code=404, detail="Файл не найден")
    return FileResponse(target)

