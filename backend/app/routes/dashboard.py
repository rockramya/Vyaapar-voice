from decimal import Decimal

from fastapi import APIRouter, Depends
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.customer import Customer
from app.models.transaction import Transaction, TransactionType
from app.schemas.dashboard import DashboardStats

router = APIRouter()


def _sum_for_type(db: Session, transaction_type: TransactionType) -> Decimal:
    value = db.scalar(
        select(func.coalesce(func.sum(Transaction.amount), 0)).where(
            Transaction.type == transaction_type.value
        )
    )
    return Decimal(str(value or 0))


@router.get("/stats", response_model=DashboardStats)
def dashboard_stats(db: Session = Depends(get_db)):
    customer_count = db.scalar(select(func.count(Customer.id))) or 0
    transaction_count = db.scalar(select(func.count(Transaction.id))) or 0
    cash_sales = _sum_for_type(db, TransactionType.CASH_SALE)
    credits = _sum_for_type(db, TransactionType.CREDIT)
    repayments = _sum_for_type(db, TransactionType.REPAYMENT)
    return DashboardStats(
        customer_count=customer_count,
        transaction_count=transaction_count,
        cash_sales_total=cash_sales,
        credit_total=credits,
        repayments_total=repayments,
        outstanding_total=credits - repayments,
    )
