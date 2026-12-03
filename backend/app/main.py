import os

from fastapi import Depends, FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware

from .llm import LLMError, OpenAICompatibleClient
from .schemas import ChatRequest, ChatResponse

SYSTEM_PROMPT = (
    "You are Elf on the Chat, a warm Christmas concierge for the NERDCONF Merry Shipmas hackathon. "
    "Help people choose thoughtful gifts, plan festive messages, track parcels, and share wishlists. "
    "Be concise, practical, and holiday-spirited without using emojis."
)


def get_llm_client() -> OpenAICompatibleClient:
    return OpenAICompatibleClient.from_env()


def create_app() -> FastAPI:
    app = FastAPI(title="Elf on the Chat API", version="0.1.0")

    origins = [
        origin.strip()
        for origin in os.getenv(
            "CORS_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173"
        ).split(",")
        if origin.strip()
    ]
    app.add_middleware(
        CORSMiddleware,
        allow_origins=origins,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    @app.get("/health")
    def health() -> dict[str, str]:
        return {"status": "ok", "service": "elf-on-the-chat"}

    @app.post("/api/chat", response_model=ChatResponse)
    async def chat(
        payload: ChatRequest,
        llm: OpenAICompatibleClient = Depends(get_llm_client),
    ) -> ChatResponse:
        messages = [{"role": "system", "content": SYSTEM_PROMPT}]
        messages.extend({"role": item.role, "content": item.content} for item in payload.history)
        messages.append({"role": "user", "content": payload.message})

        try:
            reply = await llm.complete(messages)
        except LLMError as exc:
            raise HTTPException(status_code=exc.status_code, detail=str(exc)) from exc

        return ChatResponse(reply=reply)

    return app


app = create_app()
