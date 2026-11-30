from decimal import Decimal

from pydantic import BaseModel


class DashboardStats(BaseModel):
    customer_count: int
    transaction_count: int
    cash_sales_total: Decimal
    credit_total: Decimal
    repayments_total: Decimal
    outstanding_total: Decimal
