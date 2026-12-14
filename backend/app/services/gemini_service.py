
import os

from dotenv import load_dotenv
from google import genai
from google.genai import types

load_dotenv()

API_KEY = os.getenv("GEMINI_API_KEY")

if not API_KEY:
    raise RuntimeError("GEMINI_API_KEY is missing from backend/.env")

client = genai.Client(api_key=API_KEY)

MODEL_NAME = "gemini-3.8-flash"


def generate_code_from_screenshot(image_bytes: bytes, mime_type: str):
    """
    Analyze a website screenshot and generate React and CSS code.
    """

    prompt = """
    You are an expert frontend developer.

    Analyze the uploaded website screenshot carefully.

    Recreate the website as accurately as possible.

    Requirements:
    1. Generate clean React JSX code.
    2. Generate separate CSS code.
    3. Match the screenshot layout, colors, spacing and typography.
    4. Make the website responsive.
    5. Use reusable React components.
    6. Do not include explanations or Markdown code fences.

    Return ONLY a valid JSON object in this format:

    {
      "react_code": "Complete React JSX code",
      "css_code": "Complete CSS code",
      "description": "Short description of the recreated website"
    }
    """

    response = client.models.generate_content(
        model=MODEL_NAME,
        contents=[
            prompt,
            types.Part.from_bytes(
                data=image_bytes,
                mime_type=mime_type
            )
        ],
        config=types.GenerateContentConfig(
            response_mime_type="application/json"
        )
    )

    if not response.text:
        raise RuntimeError("Gemini returned an empty response.")

    return response.text
