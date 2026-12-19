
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


def refine_generated_code(react_code: str, css_code: str, instruction: str):
    """
    Refine existing React and CSS code based on a user's instruction.
    """

    prompt = f"""
    You are an expert frontend developer refining an existing website.

    The user wants this change:
    {instruction}

    EXISTING REACT CODE:
    {react_code}

    EXISTING CSS CODE:
    {css_code}

    Requirements:
    1. Apply the user's requested changes accurately.
    2. Preserve existing functionality unless the instruction requires changing it.
    3. Return complete React JSX code, not only modified snippets.
    4. Return complete CSS code, not only modified snippets.
    5. Keep React and CSS consistent with each other.
    6. Maintain responsive design for desktop, tablet, and mobile.
    7. Do not add explanations or Markdown code fences.
    8. Do not remove unrelated components or features.

    Return ONLY a valid JSON object in this format:

    {{
      "react_code": "Complete refined React JSX code",
      "css_code": "Complete refined CSS code",
      "description": "Short description of the changes"
    }}
    """

    response = client.models.generate_content(
        model=MODEL_NAME,
        contents=prompt,
        config=types.GenerateContentConfig(
            response_mime_type="application/json",
            temperature=0.2
        )
    )

    if not response.text:
        raise RuntimeError("Gemini returned an empty refinement response.")

    return response.text
