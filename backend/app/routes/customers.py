from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.customer import Customer
from app.models.transaction import Transaction
from app.schemas.customer import CustomerCreate, CustomerLedger, CustomerRead
from app.schemas.transaction import TransactionRead
from app.services.transaction_service import customer_balance, get_customer_or_404

router = APIRouter()


@router.post("", response_model=CustomerRead, status_code=status.HTTP_201_CREATED)
def create_customer(payload: CustomerCreate, db: Session = Depends(get_db)):
    customer = Customer(name=payload.name, phone=payload.phone or None)
    db.add(customer)
    db.commit()
    db.refresh(customer)
    return customer


@router.get("", response_model=list[CustomerRead])
def list_customers(db: Session = Depends(get_db)):
    return db.scalars(select(Customer).order_by(Customer.name, Customer.id)).all()


@router.get("/{customer_id}", response_model=CustomerRead)
def get_customer(customer_id: int, db: Session = Depends(get_db)):
    return get_customer_or_404(db, customer_id)


@router.get("/{customer_id}/ledger", response_model=CustomerLedger)
def get_customer_ledger(customer_id: int, db: Session = Depends(get_db)):
    customer = get_customer_or_404(db, customer_id)
    transactions = db.scalars(
        select(Transaction)
        .where(Transaction.customer_id == customer_id)
        .order_by(Transaction.created_at.desc(), Transaction.id.desc())
    ).all()
    data = CustomerRead.model_validate(customer).model_dump()
    data["outstanding_balance"] = customer_balance(db, customer_id)
    data["transactions"] = [TransactionRead.model_validate(item) for item in transactions]
    return data
