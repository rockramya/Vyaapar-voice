export const formatINR = (value: number | string) =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2 }).format(Number(value) || 0)

export const formatDate = (value: string) => new Intl.DateTimeFormat('en-IN', {
  day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit',
}).format(new Date(value))

export const formatShortDate = (value: string) => new Intl.DateTimeFormat('en-IN', {
  day: 'numeric', month: 'short',
}).format(new Date(value))

export const transactionLabel = (type: string) => ({
  CASH_SALE: 'Cash sale', CREDIT: 'Credit given', REPAYMENT: 'Repayment',
}[type] ?? type)

export const todayLocalKey = () => {
  const now = new Date()
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
}

export const localDateKey = (value: string) => {
  const date = new Date(value)
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}
