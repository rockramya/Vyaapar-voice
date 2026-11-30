from datetime import datetime
from decimal import Decimal

from pydantic import BaseModel, ConfigDict, Field, StringConstraints
from typing_extensions import Annotated
from app.schemas.transaction import TransactionRead


NonEmptyName = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=120)]
PhoneNumber = Annotated[str, StringConstraints(strip_whitespace=True, min_length=3, max_length=32)]


class CustomerCreate(BaseModel):
    name: NonEmptyName
    phone: PhoneNumber | None = None


class CustomerRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    phone: str | None
    created_at: datetime


class CustomerLedger(CustomerRead):
    outstanding_balance: Annotated[Decimal, Field(ge=0)]
    transactions: list[TransactionRead]
