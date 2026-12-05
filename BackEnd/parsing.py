
import google.generativeai as genai
import json
from PIL import Image

genai.configure(api_key="AIzaSyD5_CdaEYivPnDyeO8bUTVmRs5ONyL3HqE")
model = genai.GenerativeModel('gemini-3.5-flash')

def analyze_trash_with_ai(pil_image: Image.Image) -> dict:
    prompt = """
    Ты эксперт по экологии. Проанализируй это фото загрязнения/мусора.
    Верни ответ СТРОГО в формате JSON, без использования markdown (без ```json ... ```) и без лишнего текста.
    Структура JSON должна быть точно такой:
    {
        "pollution_score": int, // Оценка загрязнения от 1 до 10 (10 - критическая свалка, 1 - один фантик)
        "trash_type": "Строка", // Главный тип мусора (например: Пластик, Строительный мусор, Электроника, Органика)
        "ai_advice": "Строка" // Короткий совет, как это утилизировать или сколько людей/техники примерно надо для уборки
    }
    """
    
    try:
        response = model.generate_content([prompt, pil_image])
        text_clean = response.text.replace("```json", "").replace("```", "").strip()
        return json.loads(text_clean)
    except Exception as e:
        print(f"--- ОШИБКА ИИ: {e} ---") 
        
        return {
            "pollution_score": 0,
            "trash_type": "Ошибка",
            "sorting_guide": "Случилась ошибка на сервере",
            "people_needed": 0,
            "ai_advice": "Не удалось подключиться к ИИ"
        }