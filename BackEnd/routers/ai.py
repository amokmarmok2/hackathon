from fastapi import APIRouter, UploadFile, File
import io
from PIL import Image
from parsing import analyze_trash_with_ai

router = APIRouter(prefix="/api/ai", tags=["AI Analysis"])


@router.post("/analyze-trash")
async def analyze_trash_photo(file: UploadFile = File(...)):
    content = await file.read()
    image = Image.open(io.BytesIO(content))
    return analyze_trash_with_ai(image, filename=file.filename or "")
