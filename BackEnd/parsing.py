import base64
import io
import json
import os
import urllib.request
from datetime import datetime
from typing import Optional
from PIL import Image, ExifTags, ImageStat


SCALE_PRESETS = {
    "small": {
        "scale_label": "Мало (1–2 мешка, 1 чел.)",
        "bags_120l": 2,
        "gloves_pairs": 2,
        "estimated_kg": 15.0,
        "pollution_score": 3,
    },
    "medium": {
        "scale_label": "Средне (5–8 мешков, 3 чел.)",
        "bags_120l": 7,
        "gloves_pairs": 4,
        "estimated_kg": 55.0,
        "pollution_score": 6,
    },
    "large": {
        "scale_label": "Крупно (нужен грузовик)",
        "bags_120l": 16,
        "gloves_pairs": 8,
        "estimated_kg": 180.0,
        "pollution_score": 9,
    },
}

HAZARD_KEYWORDS = (
    "строительный",
    "бетон",
    "кирпич",
    "асбест",
    "химикат",
    "ртуть",
    "биоотход",
    "медицинск",
    "кислот",
    "растворител",
)


def _rational_to_float(val) -> float:
    try:
        return float(val)
    except Exception:
        if isinstance(val, tuple) and len(val) == 2 and val[1]:
            return val[0] / val[1]
        return 0.0


def extract_exif_metadata(pil_image: Image.Image) -> dict:
    """Извлекает дату съемки и GPS-координаты из EXIF (если есть)."""
    result = {"exif_timestamp": None, "exif_gps": None}
    try:
        exif_raw = pil_image.getexif()
        if not exif_raw:
            return result

        exif = {ExifTags.TAGS.get(k, k): v for k, v in exif_raw.items()}
        dt_str = exif.get("DateTimeOriginal") or exif.get("DateTimeDigitized") or exif.get("DateTime")
        if dt_str and isinstance(dt_str, str):
            try:
                dt = datetime.strptime(dt_str.strip(), "%Y:%m:%d %H:%M:%S")
                result["exif_timestamp"] = dt.isoformat()
            except ValueError:
                pass

        gps_ifd = exif_raw.get_ifd(0x8825) if hasattr(exif_raw, "get_ifd") else exif.get("GPSInfo")
        if isinstance(gps_ifd, dict):
            gps = {ExifTags.GPSTAGS.get(k, k): v for k, v in gps_ifd.items()}
            lat_vals = gps.get("GPSLatitude")
            lon_vals = gps.get("GPSLongitude")
            if lat_vals and lon_vals and len(lat_vals) == 3 and len(lon_vals) == 3:
                lat = (
                    _rational_to_float(lat_vals[0])
                    + _rational_to_float(lat_vals[1]) / 60.0
                    + _rational_to_float(lat_vals[2]) / 3600.0
                )
                lon = (
                    _rational_to_float(lon_vals[0])
                    + _rational_to_float(lon_vals[1]) / 60.0
                    + _rational_to_float(lon_vals[2]) / 3600.0
                )
                if gps.get("GPSLatitudeRef") == "S":
                    lat = -lat
                if gps.get("GPSLongitudeRef") == "W":
                    lon = -lon
                if -90 <= lat <= 90 and -180 <= lon <= 180 and (lat != 0 or lon != 0):
                    result["exif_gps"] = f"{lat:.6f}, {lon:.6f}"
    except Exception:
        pass
    return result


def _image_to_base64_jpeg(pil_image: Image.Image) -> str:
    img = pil_image.convert("RGB")
    img.thumbnail((768, 768))
    buf = io.BytesIO()
    img.save(buf, format="JPEG", quality=82)
    return base64.b64encode(buf.getvalue()).decode("ascii")


def _call_free_vlm_if_configured(pil_image: Image.Image) -> Optional[dict]:
    """
    Опциональный бесплатный VLM-провайдер (Groq / OpenRouter / локальный Ollama).
    Работает только если задан соответствующий env-ключ, иначе сразу None.
    """
    groq_key = os.getenv("GROQ_API_KEY")
    openrouter_key = os.getenv("OPENROUTER_API_KEY")
    ollama_url = os.getenv("OLLAMA_URL")

    if not any([groq_key, openrouter_key, ollama_url]):
        return None

    b64 = _image_to_base64_jpeg(pil_image)
    prompt = (
        "Ты экологический аудитор. Проанализируй фото мусора и верни СТРОГО JSON без markdown:\n"
        "{\n"
        '  "fractions": "ПЭТ / Стекло / Смешанный ТБО",\n'
        '  "scale": "small" | "medium" | "large",\n'
        '  "is_hazardous": false,\n'
        '  "hazard_reason": null,\n'
        '  "ai_advice": "Краткая рекомендация по сортировке и уборке"\n'
        "}\n"
        "Если на фото строительный мусор, химикаты, ртуть, шифер или биоотходы — поставь is_hazardous: true и укажи hazard_reason."
    )

    if groq_key:
        url = "https://api.groq.com/openai/v1/chat/completions"
        headers = {"Authorization": f"Bearer {groq_key}", "Content-Type": "application/json"}
        model_name = os.getenv("GROQ_VISION_MODEL", "meta-llama/llama-4-scout-17b-16e-instruct")
        provider = "groq-free"
    elif openrouter_key:
        url = "https://openrouter.ai/api/v1/chat/completions"
        headers = {"Authorization": f"Bearer {openrouter_key}", "Content-Type": "application/json"}
        model_name = os.getenv("OPENROUTER_VISION_MODEL", "google/gemma-3-12b-it:free")
        provider = "openrouter-free"
    else:
        url = f"{ollama_url.rstrip('/')}/v1/chat/completions"
        headers = {"Content-Type": "application/json"}
        model_name = os.getenv("OLLAMA_VISION_MODEL", "llava")
        provider = "ollama-local"

    body = json.dumps(
        {
            "model": model_name,
            "temperature": 0.1,
            "messages": [
                {
                    "role": "user",
                    "content": [
                        {"type": "text", "text": prompt},
                        {"type": "image_url", "image_url": {"url": f"data:image/jpeg;base64,{b64}"}},
                    ],
                }
            ],
        }
    ).encode("utf-8")

    try:
        req = urllib.request.Request(url, data=body, headers=headers, method="POST")
        with urllib.request.urlopen(req, timeout=12) as resp:
            data = json.loads(resp.read().decode("utf-8"))
        raw_text = data["choices"][0]["message"]["content"]
        clean = raw_text.replace("```json", "").replace("```", "").strip()
        parsed = json.loads(clean)
        parsed["provider"] = provider
        return parsed
    except Exception as exc:
        print(f"[AI] External free VLM fallback ({provider}): {exc}")
        return None


def _local_cv_analyze(pil_image: Image.Image, filename: str = "") -> dict:
    """
    100% бесплатный локальный анализатор на Pillow (без токенов и внешнего API).
    Оценивает визуальную замусоренность, цветовые кластеры фракций и опасные признаки.
    """
    img = pil_image.convert("RGB").resize((128, 128))
    hsv = img.convert("HSV")
    pixels_rgb = list(img.getdata())
    pixels_hsv = list(hsv.getdata())
    total = len(pixels_rgb)

    bright_plastic = 0
    glass_like = 0
    organic_green = 0
    gray_debris = 0
    hazard_orange_red = 0

    for (r, g, b), (h, s, v) in zip(pixels_rgb, pixels_hsv):
        if s > 95 and v > 90:
            bright_plastic += 1
        if 110 <= h <= 165 and s >= 45 and v >= 100:
            glass_like += 1
        if 55 <= h <= 105 and s >= 40:
            organic_green += 1
        if s < 35 and 70 <= v <= 195:
            gray_debris += 1
        if (h < 18 or h > 240) and s > 150 and v > 120:
            hazard_orange_red += 1

    stat = ImageStat.Stat(img)
    stddev_avg = sum(stat.stddev) / 3.0

    plastic_ratio = bright_plastic / total
    glass_ratio = glass_like / total
    gray_ratio = gray_debris / total
    hazard_ratio = hazard_orange_red / total

    # Определяем масштаб по визуальной сложности/разнородности сцены
    if stddev_avg > 62 or (plastic_ratio + gray_ratio) > 0.58:
        scale = "large"
    elif stddev_avg > 44 or (plastic_ratio + glass_ratio) > 0.28:
        scale = "medium"
    else:
        scale = "small"

    fractions_list = []
    if plastic_ratio >= 0.08:
        fractions_list.append("ПЭТ")
    if glass_ratio >= 0.06:
        fractions_list.append("Стекло")
    fractions_list.append("Смешанный ТБО")

    fname_lower = (filename or "").lower()
    is_hazardous = False
    hazard_reason = None

    if any(k in fname_lower for k in ("hazard", "chem", "stroy", "build", "mercury", "bio", "опасн", "строй")):
        is_hazardous = True
        hazard_reason = "Обнаружены признаки опасных/строительных отходов"
    elif gray_ratio > 0.68 and plastic_ratio < 0.04:
        is_hazardous = True
        hazard_reason = "Преобладание бетонной/строительной пыли и обломков"
    elif hazard_ratio > 0.28:
        is_hazardous = True
        hazard_reason = "Подозрение на химическую тару или маркировку опасности"

    fractions_str = " / ".join(dict.fromkeys(fractions_list))
    if is_hazardous:
        fractions_str = f"Строительный мусор / Опасные отходы ({fractions_str})"

    return {
        "fractions": fractions_str,
        "scale": scale,
        "is_hazardous": is_hazardous,
        "hazard_reason": hazard_reason,
        "ai_advice": (
            "Требуется передача в спецслужбы — обычным волонтерам уборка запрещена."
            if is_hazardous
            else f"Рекомендуется раздельный сбор ({fractions_str}) в мешки 120 л с обязательным вывозом по слоту."
        ),
        "provider": "local-cv-free",
    }


def analyze_trash_with_ai(pil_image: Image.Image, filename: str = "") -> dict:
    exif = extract_exif_metadata(pil_image)
    raw = _call_free_vlm_if_configured(pil_image) or _local_cv_analyze(pil_image, filename=filename)

    scale = raw.get("scale") if raw.get("scale") in SCALE_PRESETS else "small"
    preset = SCALE_PRESETS[scale]

    fractions = (raw.get("fractions") or "ПЭТ / Смешанный ТБО").strip()
    is_hazardous = bool(raw.get("is_hazardous", False))
    hazard_reason = raw.get("hazard_reason")
    if not is_hazardous and any(k in fractions.lower() for k in HAZARD_KEYWORDS):
        is_hazardous = True
        hazard_reason = hazard_reason or "Опасная фракция отходов"

    return {
        "fractions": fractions,
        "scale": scale,
        "scale_label": preset["scale_label"],
        "bags_120l": preset["bags_120l"],
        "gloves_pairs": preset["gloves_pairs"],
        "estimated_kg": preset["estimated_kg"],
        "is_hazardous": is_hazardous,
        "hazard_reason": hazard_reason,
        "pollution_score": preset["pollution_score"],
        "trash_type": fractions.split("/")[0].strip(),
        "ai_advice": raw.get("ai_advice") or "Используйте плотные перчатки и мешки 120 л.",
        "exif_timestamp": exif["exif_timestamp"],
        "exif_gps": exif["exif_gps"],
        "provider": raw.get("provider", "local-cv-free"),
    }
