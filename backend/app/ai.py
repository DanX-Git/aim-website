
def gemini_request(contents, system_instruction):
    key = os.getenv("GEMINI_API_KEY")

    if not key:
        raise AIUnavailable("GEMINI_API_KEY is missing on Render.")

    model = os.getenv("GEMINI_MODEL", "gemini-2.5-flash")
    url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent"

    body = {
        "systemInstruction": {
            "parts": [{"text": system_instruction}]
        },
        "contents": contents,
        "generationConfig": {
            "temperature": 0.7,
            "maxOutputTokens": 4000
        }
    }

    try:
        r = httpx.post(
            url,
            timeout=90,
            headers={
                "x-goog-api-key": key,
                "Content-Type": "application/json"
            },
            json=body
        )

        if r.status_code >= 400:
            print("GEMINI STATUS:", r.status_code)
            print("GEMINI DETAILS:", r.text[:2000])
            raise AIUnavailable(f"Gemini API returned HTTP {r.status_code}.")

        data = r.json()
        parts = data["candidates"][0]["content"]["parts"]
        result = "".join(p.get("text", "") for p in parts).strip()

        if not result:
            raise AIUnavailable("Gemini returned an empty answer.")

        return result

    except AIUnavailable:
        raise

    except Exception as e:
        print("GEMINI ERROR:", repr(e))
        raise AIUnavailable("Gemini connection or response error.")
