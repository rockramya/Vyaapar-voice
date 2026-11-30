from decimal import Decimal


def test_customer_ledger_and_repayment_balance(client):
    customer_response = client.post("/api/customers", json={"name": "Asha Patel", "phone": "1234567890"})
    assert customer_response.status_code == 201
    customer_id = customer_response.json()["id"]

    credit = client.post(
        "/api/transactions/credit", json={"customer_id": customer_id, "amount": "125.50"}
    )
    assert credit.status_code == 201
    repayment = client.post(
        "/api/transactions/repayment", json={"customer_id": customer_id, "amount": "25.50"}
    )
    assert repayment.status_code == 201

    ledger = client.get(f"/api/customers/{customer_id}/ledger")
    assert ledger.status_code == 200
    assert Decimal(ledger.json()["outstanding_balance"]) == Decimal("100.00")
    assert len(ledger.json()["transactions"]) == 2


def test_cash_sale_dashboard_and_transaction_history(client):
    response = client.post("/api/transactions/cash-sale", json={"amount": "40.00"})
    assert response.status_code == 201
    assert response.json()["type"] == "CASH_SALE"

    history = client.get("/api/transactions")
    dashboard = client.get("/api/dashboard/stats")
    assert len(history.json()) == 1
    assert Decimal(dashboard.json()["cash_sales_total"]) == Decimal("40.00")
    assert Decimal(dashboard.json()["outstanding_total"]) == Decimal("0")


def test_rejects_invalid_amount_and_overpayment(client):
    invalid = client.post("/api/transactions/cash-sale", json={"amount": "-1"})
    customer_id = client.post("/api/customers", json={"name": "Ravi"}).json()["id"]
    no_credit = client.post(
        "/api/transactions/repayment", json={"customer_id": customer_id, "amount": "1.00"}
    )
    assert invalid.status_code == 422
    assert no_credit.status_code == 409


def test_missing_customer_returns_404(client):
    response = client.get("/api/customers/999")
    assert response.status_code == 404
