from datetime import datetime
from decimal import Decimal
from typing import Annotated, Literal

from pydantic import BaseModel, ConfigDict, Field


Money = Annotated[Decimal, Field(gt=0, max_digits=12, decimal_places=2)]


class CashSaleCreate(BaseModel):
    amount: Money
    customer_id: int | None = Field(default=None, gt=0)
    note: str | None = Field(default=None, max_length=500)


class CreditCreate(BaseModel):
    customer_id: int = Field(gt=0)
    amount: Money
    note: str | None = Field(default=None, max_length=500)


class RepaymentCreate(BaseModel):
    customer_id: int = Field(gt=0)
    amount: Money
    note: str | None = Field(default=None, max_length=500)


class TransactionRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    customer_id: int | None
    type: Literal["CASH_SALE", "CREDIT", "REPAYMENT"]
    amount: Decimal
    note: str | None
    created_at: datetime
