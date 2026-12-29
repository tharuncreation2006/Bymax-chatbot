"""Vercel Python serverless entrypoint wrapping the FastAPI Baymax AI application."""

from backend.main import app

__all__ = ["app"]
