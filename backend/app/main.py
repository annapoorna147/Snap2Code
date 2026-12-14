
from fastapi import FastAPI, UploadFile, File, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from app.services.gemini_service import generate_code_from_screenshot
import json

app = FastAPI(
    title="Snap2Code AI",
    description="AI Screenshot to Frontend Code Generator",
    version="1.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://localhost:5174"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/")
def home():
    return {
        "message": "Snap2Code AI Backend is running!"
    }


@app.get("/health")
def health():
    return {
        "status": "healthy",
        "service": "Snap2Code AI"
    }


@app.post("/api/generate")
async def generate_code(file: UploadFile = File(...)):

    allowed_types = [
        "image/png",
        "image/jpeg",
        "image/webp"
    ]

    if file.content_type not in allowed_types:
        raise HTTPException(
            status_code=400,
            detail="Only PNG, JPG and WEBP images are supported."
        )

    image_bytes = await file.read()

    if not image_bytes:
        raise HTTPException(
            status_code=400,
            detail="Uploaded image is empty."
        )

    if len(image_bytes) > 10 * 1024 * 1024:
        raise HTTPException(
            status_code=400,
            detail="Image must be smaller than 10 MB."
        )

    try:
        result = generate_code_from_screenshot(
            image_bytes,
            file.content_type
        )

        generated_data = json.loads(result)

        return {
            "success": True,
            "data": generated_data
        }

    except json.JSONDecodeError:
        raise HTTPException(
            status_code=502,
            detail="Gemini returned an invalid JSON response."
        )

    except Exception as error:
        raise HTTPException(
            status_code=500,
            detail=f"Code generation failed: {str(error)}"
        )
