from decimal import Decimal

from fastapi import HTTPException, status
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.models.customer import Customer
from app.models.transaction import Transaction, TransactionType


def get_customer_or_404(db: Session, customer_id: int) -> Customer:
    customer = db.get(Customer, customer_id)
    if customer is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Customer not found")
    return customer


def customer_balance(db: Session, customer_id: int) -> Decimal:
    credit = db.scalar(
        select(func.coalesce(func.sum(Transaction.amount), 0)).where(
            Transaction.customer_id == customer_id,
            Transaction.type == TransactionType.CREDIT.value,
        )
    )
    repayments = db.scalar(
        select(func.coalesce(func.sum(Transaction.amount), 0)).where(
            Transaction.customer_id == customer_id,
            Transaction.type == TransactionType.REPAYMENT.value,
        )
    )
    return Decimal(str(credit or 0)) - Decimal(str(repayments or 0))


def record_transaction(
    db: Session,
    transaction_type: TransactionType,
    amount: Decimal,
    customer_id: int | None = None,
    note: str | None = None,
) -> Transaction:
    if amount <= 0:
        raise HTTPException(status_code=422, detail="Amount must be greater than zero")
    if customer_id is not None:
        get_customer_or_404(db, customer_id)
    if transaction_type == TransactionType.REPAYMENT:
        balance = customer_balance(db, customer_id)  # customer_id is required for repayment APIs
        if amount > balance:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="Repayment cannot exceed the customer's outstanding balance",
            )

    transaction = Transaction(
        customer_id=customer_id,
        type=transaction_type.value,
        amount=amount,
        note=note,
    )
    db.add(transaction)
    db.commit()
    db.refresh(transaction)
    return transaction
