from fastapi import APIRouter, Depends, Query, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.transaction import Transaction, TransactionType
from app.schemas.transaction import CashSaleCreate, CreditCreate, RepaymentCreate, TransactionRead
from app.services.transaction_service import record_transaction

router = APIRouter()


@router.post("/cash-sale", response_model=TransactionRead, status_code=status.HTTP_201_CREATED)
def record_cash_sale(payload: CashSaleCreate, db: Session = Depends(get_db)):
    return record_transaction(
        db, TransactionType.CASH_SALE, payload.amount, payload.customer_id, payload.note
    )


@router.post("/credit", response_model=TransactionRead, status_code=status.HTTP_201_CREATED)
def record_credit(payload: CreditCreate, db: Session = Depends(get_db)):
    return record_transaction(db, TransactionType.CREDIT, payload.amount, payload.customer_id, payload.note)


@router.post("/repayment", response_model=TransactionRead, status_code=status.HTTP_201_CREATED)
def record_repayment(payload: RepaymentCreate, db: Session = Depends(get_db)):
    return record_transaction(
        db, TransactionType.REPAYMENT, payload.amount, payload.customer_id, payload.note
    )


@router.get("", response_model=list[TransactionRead])
def list_transactions(
    customer_id: int | None = Query(default=None, gt=0),
    transaction_type: TransactionType | None = None,
    limit: int = Query(default=100, ge=1, le=500),
    offset: int = Query(default=0, ge=0),
    db: Session = Depends(get_db),
):
    query = select(Transaction)
    if customer_id is not None:
        query = query.where(Transaction.customer_id == customer_id)
    if transaction_type is not None:
        query = query.where(Transaction.type == transaction_type.value)
    return db.scalars(query.order_by(Transaction.created_at.desc(), Transaction.id.desc()).limit(limit).offset(offset)).all()
