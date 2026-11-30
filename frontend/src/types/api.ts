export type TransactionType = 'CASH_SALE' | 'CREDIT' | 'REPAYMENT'
export type SpeechLanguage = 'en-IN' | 'hi-IN' | 'kn-IN'

export interface TransactionExtraction {
  customer_name: string | null
  amount: string | number | null
  transaction_type: TransactionType | null
  description: string
  source: 'gemini' | 'rules'
  notice: string | null
}

export interface Customer {
  id: number
  name: string
  phone: string | null
  created_at: string
}

export interface Transaction {
  id: number
  customer_id: number | null
  type: TransactionType
  amount: string | number
  note: string | null
  created_at: string
}

export interface CustomerLedger extends Customer {
  outstanding_balance: string | number
  transactions: Transaction[]
}

export interface DashboardStats {
  customer_count: number
  transaction_count: number
  cash_sales_total: string | number
  credit_total: string | number
  repayments_total: string | number
  outstanding_total: string | number
}

export interface CustomerInput {
  name: string
  phone?: string
}

export interface TransactionInput {
  customer_id?: number
  amount: number
  note?: string
}
