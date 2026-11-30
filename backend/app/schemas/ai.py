from decimal import Decimal
from typing import Literal

from pydantic import BaseModel, Field, StringConstraints
from typing_extensions import Annotated

from app.models.transaction import TransactionType


TranscriptText = Annotated[str, StringConstraints(strip_whitespace=True, min_length=2, max_length=2000)]


class TransactionExtractionRequest(BaseModel):
    transcript: TranscriptText
    language: Literal["en-IN", "hi-IN", "kn-IN"] = "en-IN"


class TransactionExtraction(BaseModel):
    customer_name: str | None = Field(default=None, max_length=120)
    amount: Decimal | None = Field(default=None, gt=0, max_digits=12, decimal_places=2)
    transaction_type: TransactionType | None = None
    description: str = Field(default="", max_length=500)


class TransactionExtractionResponse(TransactionExtraction):
    source: Literal["gemini", "rules"]
    notice: str | None = None
