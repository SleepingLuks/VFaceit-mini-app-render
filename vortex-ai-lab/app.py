import asyncio
import base64
import json
from urllib.parse import urlparse

import httpx
from fastapi import FastAPI, File, Form, HTTPException, UploadFile
from fastapi.responses import HTMLResponse

app = FastAPI(title="VORTEX AI LAB", docs_url=None, redoc_url=None)

ALLOWED_HOSTS = {"api.openai.com", "openrouter.ai", "api.groq.com", "generativelanguage.googleapis.com"}
MAX_IMAGE_BYTES = 8 * 1024 * 1024
ALLOWED_TYPES = {"image/png", "image/jpeg", "image/webp"}

PROMPT = """Ты анализируешь скриншот итоговой таблицы матча Block Strike.
Извлеки только то, что реально видно на изображении. Не додумывай нечитаемые значения.
Верни JSON без Markdown и пояснений со структурой:
{
  "map": "название карты или null",
  "score": {"team_a": "счёт или null", "team_b": "счёт или null"},
  "winner": "название команды/игрока или null",
  "players": [
    {"nickname": "ник", "kills": число или null, "deaths": число или null, "team": "A/B/unknown", "confidence": 0.0}
  ],
  "uncertain_fields": ["поля, которые плохо читаются"],
  "notes": "короткое замечание"
}
confidence — твоя оценка уверенности от 0 до 1. Если поле не видно, ставь null.
Не считай этот скриншот доказательством подлинности: оценивай только видимое содержимое.
"""

def validate_endpoint(raw: str) -> str:
    value = (raw or "").strip().rstrip("/")
    parsed = urlparse(value)
    if parsed.scheme != "https" or parsed.hostname not in ALLOWED_HOSTS:
        raise HTTPException(
            status_code=400,
            detail="Разрешены только HTTPS API: Gemini, OpenAI, OpenRouter или Groq."
        )
    if parsed.username or parsed.password or parsed.query or parsed.fragment:
        raise HTTPException(status_code=400, detail="Укажите чистый адрес API без логина, пароля и параметров.")
    return value

@app.get("/", response_class=HTMLResponse)
async def home():
    with open("index.html", "r", encoding="utf-8") as f:
        return f.read()

@app.get("/health")
async def health():
    return {"status": "ok", "service": "VORTEX AI LAB"}

@app.post("/api/check-key")
async def check_key(
    api_key: str = Form(...),
    base_url: str = Form("https://openrouter.ai/api/v1")
):
    key = api_key.strip()
    if not key or len(key) > 500:
        raise HTTPException(status_code=400, detail="Введи API-ключ.")
    endpoint = validate_endpoint(base_url)
    host = urlparse(endpoint).hostname
    check_url = endpoint + ("/auth/key" if host == "openrouter.ai" else "/models")
    headers = {"x-goog-api-key": key} if host == "generativelanguage.googleapis.com" else {"Authorization": f"Bearer {key}"}
    try:
        async with httpx.AsyncClient(timeout=httpx.Timeout(20.0, connect=10.0)) as client:
            response = await client.get(check_url, headers=headers)
    except httpx.TimeoutException:
        raise HTTPException(status_code=504, detail="Провайдер не ответил вовремя.")
    except httpx.HTTPError:
        raise HTTPException(status_code=502, detail="Не удалось связаться с API провайдера.")
    if response.status_code in (401, 403):
        return {"valid": False, "message": "Ключ отклонён. Проверь его и доступ к API."}
    if response.status_code >= 400:
        return {"valid": False, "message": f"Провайдер вернул HTTP {response.status_code}. Проверь настройки аккаунта."}
    return {"valid": True, "message": "Ключ принят провайдером. Доступ к API работает."}


# Jobs stay in memory only; the browser polls instead of holding a long HTTP request.
import uuid
ANALYSIS_JOBS = {}

async def run_analysis_job(job_id: str, endpoint: str, key: str, model_name: str, payload: dict):
    is_gemini = urlparse(endpoint).hostname == "generativelanguage.googleapis.com"
    models_to_try = [model_name]
    backup_model = "gemini-2.5-flash-lite" if model_name != "gemini-2.5-flash-lite" else "gemini-3.8-flash"
    if is_gemini and model_name != backup_model:
        models_to_try.append(backup_model)

    last_error = "Не удалось выполнить анализ."
    response = None
    model_used = model_name
    try:
        async with httpx.AsyncClient(timeout=httpx.Timeout(120.0, connect=20.0)) as client:
            for candidate_model in models_to_try:
                model_used = candidate_model
                attempts = 3 if is_gemini else 1
                for attempt in range(attempts):
                    request_url = f"{endpoint}/models/{candidate_model}:generateContent" if is_gemini else endpoint + "/chat/completions"
                    headers = {"x-goog-api-key": key, "Content-Type": "application/json"} if is_gemini else {"Authorization": f"Bearer {key}", "Content-Type": "application/json"}
                    request_payload = payload if is_gemini else {**payload, "model": candidate_model}
                    try:
                        response = await client.post(request_url, headers=headers, json=request_payload)
                    except httpx.TimeoutException:
                        last_error = "Истекло время ожидания ответа модели."
                        if is_gemini and attempt < attempts - 1:
                            await asyncio.sleep(2 ** attempt)
                            continue
                        break
                    except httpx.HTTPError:
                        last_error = "Не удалось связаться с API провайдера."
                        break

                    if response.status_code < 400:
                        break

                    try:
                        error_data = response.json()
                        error_obj = error_data.get("error", {})
                        last_error = str(error_obj.get("message") or error_data.get("message") or f"HTTP {response.status_code}")[:500]
                    except Exception:
                        last_error = f"Провайдер вернул HTTP {response.status_code}"

                    retryable = response.status_code in (500, 502, 503, 504)
                    quota_limited = response.status_code == 429
                    if is_gemini and retryable and attempt < attempts - 1:
                        await asyncio.sleep(2 ** attempt)
                        continue
                    if is_gemini and (retryable or quota_limited):
                        break
                    ANALYSIS_JOBS[job_id] = {"status": "error", "message": last_error}
                    return

                if response is not None and response.status_code < 400:
                    break
                # For Gemini overload/quota responses, move to the backup model.
                if not is_gemini or (response is not None and response.status_code not in (429, 500, 502, 503, 504)):
                    ANALYSIS_JOBS[job_id] = {"status": "error", "message": last_error}
                    return

            if response is None or response.status_code >= 400:
                ANALYSIS_JOBS[job_id] = {
                    "status": "error",
                    "message": "Основная и резервная модели Gemini сейчас недоступны. Последняя ошибка: " + last_error
                }
                return

        data = response.json()
        if is_gemini:
            candidates = data.get("candidates") or []
            parts = ((candidates[0].get("content") or {}).get("parts") or []) if candidates else []
            answer = "\n".join(str(part.get("text", "")) for part in parts if isinstance(part, dict) and part.get("text"))
            if not answer:
                feedback = data.get("promptFeedback") or {}
                raise ValueError("Gemini не вернул текстовый ответ. Причина: " + str(feedback.get("blockReason") or "пустой ответ модели") + ".")
        else:
            answer = data["choices"][0]["message"]["content"]
            if isinstance(answer, list):
                answer = "\n".join(str(part.get("text", "")) for part in answer if isinstance(part, dict))
        answer = str(answer).strip()

        cleaned = answer
        if cleaned.startswith("```"):
            cleaned = cleaned.strip("`")
            if cleaned.lower().startswith("json"):
                cleaned = cleaned[4:].strip()
        try:
            parsed = json.loads(cleaned)
        except Exception:
            parsed = None

        fallback_used = is_gemini and model_used != model_name
        if fallback_used and isinstance(parsed, dict):
            previous_note = str(parsed.get("notes") or "").strip()
            parsed["notes"] = (previous_note + " " if previous_note else "") + f"Основная модель {model_name} была перегружена; результат получен резервной моделью {model_used}."
        ANALYSIS_JOBS[job_id] = {
            "status": "done",
            "model": model_used,
            "requested_model": model_name,
            "fallback_used": fallback_used,
            "result": parsed,
            "raw_text": answer if parsed is None else None
        }
    except httpx.TimeoutException:
        ANALYSIS_JOBS[job_id] = {"status": "error", "message": "ИИ не ответил за отведённое время. Попробуй повторить позже."}
    except Exception as exc:
        ANALYSIS_JOBS[job_id] = {"status": "error", "message": "Ошибка обработки ответа ИИ: " + str(exc)[:300]}

@app.post("/api/analyze")
async def analyze(
    api_key: str = Form(...),
    base_url: str = Form("https://openrouter.ai/api/v1"),
    model: str = Form(...),
    image: UploadFile = File(...)
):
    import asyncio
    key = api_key.strip()
    model_name = model.strip()
    if not key or len(key) > 500:
        raise HTTPException(status_code=400, detail="Проверь API-ключ.")
    if not model_name or len(model_name) > 200:
        raise HTTPException(status_code=400, detail="Укажи название модели.")
    endpoint = validate_endpoint(base_url)
    is_gemini = urlparse(endpoint).hostname == "generativelanguage.googleapis.com"
    content_type = (image.content_type or "").lower()
    if content_type not in ALLOWED_TYPES:
        raise HTTPException(status_code=415, detail="Поддерживаются PNG, JPG и WEBP.")
    raw = await image.read(MAX_IMAGE_BYTES + 1)
    if not raw:
        raise HTTPException(status_code=400, detail="Файл пустой.")
    if len(raw) > MAX_IMAGE_BYTES:
        raise HTTPException(status_code=413, detail="Максимальный размер скриншота — 8 МБ.")
    encoded = base64.b64encode(raw).decode("ascii")
    data_url = f"data:{content_type};base64,{encoded}"
    if is_gemini:
        payload = {
            "contents": [{
                "role": "user",
                "parts": [
                    {"text": PROMPT + "\nПроанализируй таблицу результатов на этом скриншоте."},
                    {"inlineData": {"mimeType": content_type, "data": encoded}}
                ]
            }],
            "generationConfig": {"temperature": 0, "responseMimeType": "application/json"}
        }
    else:
        payload = {
            "model": model_name,
            "temperature": 0,
            "messages": [
                {"role": "system", "content": PROMPT},
                {"role": "user", "content": [
                    {"type": "text", "text": "Проанализируй таблицу результатов на этом скриншоте."},
                    {"type": "image_url", "image_url": {"url": data_url}}
                ]}
            ]
        }
    job_id = uuid.uuid4().hex
    ANALYSIS_JOBS[job_id] = {"status": "processing"}
    asyncio.create_task(run_analysis_job(job_id, endpoint, key, model_name, payload))
    return {"job_id": job_id, "status": "processing"}

@app.get("/api/analyze/{job_id}")
async def get_analysis(job_id: str):
    job = ANALYSIS_JOBS.get(job_id)
    if not job:
        raise HTTPException(status_code=404, detail="Задача не найдена. Запусти анализ ещё раз.")
    return job
