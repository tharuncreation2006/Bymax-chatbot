"""Configuration settings for the Baymax Emotion Bot backend."""

import io
from pathlib import Path
import os
from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent.parent
BACKEND_DIR = Path(__file__).resolve().parent


def _safe_load_dotenv(env_path: Path) -> None:
    """Load a .env file safely across UTF-8, UTF-8-BOM, and Windows UTF-16 encodings."""
    if not env_path.is_file():
        return
    raw = env_path.read_bytes()
    if not raw:
        return
    for encoding in ("utf-8-sig", "utf-16", "utf-16-le", "cp1252"):
        try:
            text = raw.decode(encoding)
            if "\x00" in text:
                continue
            load_dotenv(stream=io.StringIO(text))
            return
        except UnicodeDecodeError:
            continue


# Load root .env if present
_safe_load_dotenv(BASE_DIR / ".env")

_DEFAULT_DB_PATH = (
    "/tmp/baymax.db"
    if os.getenv("VERCEL")
    else str(BACKEND_DIR / "baymax.db")
)
DB_PATH = os.getenv("BAYMAX_DB_PATH", _DEFAULT_DB_PATH)
HOST = os.getenv("BAYMAX_HOST", "0.0.0.0")
PORT = int(os.getenv("BAYMAX_PORT", "8000"))

GEMINI_MODEL = os.getenv("GEMINI_MODEL", "gemini-2.5-flash")

DEFAULT_CORS_ORIGINS = [
    "http://localhost:5173",
    "http://127.0.0.1:5173",
    "http://localhost:4173",
    "http://127.0.0.1:4173",
    "http://localhost:3000",
    "http://127.0.0.1:3000",
]


def get_cors_origins() -> list[str]:
    """Return allowed CORS origins from env or sensible local dev defaults."""
    raw = os.getenv("BAYMAX_CORS_ORIGINS", "")
    if raw.strip():
        return [origin.strip() for origin in raw.split(",") if origin.strip()]
    return DEFAULT_CORS_ORIGINS


def resolve_api_key(override_key: str | None = None) -> str:
    """Resolve Gemini / Emotional Health API key from explicit override or environment."""
    if override_key and override_key.strip():
        return override_key.strip()

    for env_name in (
        "GEMINI_API_KEY",
        "EMOTIONAL_HEALTH_API_KEY",
        "VITE_GEMINI_API_KEY",
        "VITE_EMOTIONAL_HEALTH_API_KEY",
        "API_KEY",
    ):
        value = os.getenv(env_name, "").strip()
        if value and value != "AIzaSy...":
            return value
    return ""
