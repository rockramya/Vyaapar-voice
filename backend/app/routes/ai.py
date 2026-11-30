from fastapi import APIRouter

from app.schemas.ai import TransactionExtractionRequest, TransactionExtractionResponse
from app.services.ai_service import extract_transaction, provider_status

router = APIRouter()


@router.get("/status", tags=["ai"])
def ai_status() -> dict[str, str]:
    """Report whether a Gemini key is configured on the backend."""
    return provider_status()


@router.post("/extract-transaction", response_model=TransactionExtractionResponse)
def extract_transaction_route(payload: TransactionExtractionRequest) -> TransactionExtractionResponse:
    """Extract a transaction draft; this route never writes to the ledger."""
    extraction, source, notice = extract_transaction(payload.transcript, payload.language)
    return TransactionExtractionResponse(**extraction.model_dump(), source=source, notice=notice)
