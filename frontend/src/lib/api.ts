import axios from 'axios'
import type { Customer, CustomerInput, CustomerLedger, DashboardStats, SpeechLanguage, Transaction, TransactionExtraction, TransactionInput, TransactionType } from '../types/api'

const defaultBaseUrl = (import.meta.env.VITE_API_BASE_URL as string | undefined) ?? 'http://localhost:8000/api'
const savedBaseUrl = localStorage.getItem('vyapaar-api-base-url')

export const api = axios.create({ baseURL: savedBaseUrl || defaultBaseUrl, timeout: 10000 })

export function updateApiBaseUrl(url: string) {
  const normalized = url.trim().replace(/\/$/, '')
  localStorage.setItem('vyapaar-api-base-url', normalized)
  api.defaults.baseURL = normalized
}

export function getApiBaseUrl() {
  return api.defaults.baseURL ?? defaultBaseUrl
}

export function getErrorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    if (error.response?.data?.detail) {
      const detail = error.response.data.detail
      return typeof detail === 'string' ? detail : 'Please check the information and try again.'
    }
    if (error.code === 'ECONNABORTED') return 'The request took too long. Check your connection and try again.'
    if (!error.response) return 'Could not connect to the Vyapaar Voice API. Check that the backend is running and the API URL is correct.'
  }
  return 'Something went wrong. Please try again.'
}

export const getCustomers = async () => (await api.get<Customer[]>('/customers')).data
export const createCustomer = async (input: CustomerInput) => (await api.post<Customer>('/customers', input)).data
export const getCustomerLedger = async (id: number) => (await api.get<CustomerLedger>(`/customers/${id}/ledger`)).data
export const getDashboard = async () => (await api.get<DashboardStats>('/dashboard/stats')).data
export const extractTransaction = async (transcript: string, language: SpeechLanguage) =>
  (await api.post<TransactionExtraction>('/ai/extract-transaction', { transcript, language })).data
export const getTransactions = async (params: { limit?: number; offset?: number; transaction_type?: TransactionType; customer_id?: number } = {}) =>
  (await api.get<Transaction[]>('/transactions', { params: { limit: 500, ...params } })).data
export async function getAllTransactions() {
  const rows: Transaction[] = []
  let offset = 0
  while (true) {
    const page = await getTransactions({ limit: 500, offset })
    rows.push(...page)
    if (page.length < 500) return rows
    offset += page.length
  }
}
export const createCashSale = async (input: TransactionInput) => (await api.post<Transaction>('/transactions/cash-sale', input)).data
export const createCredit = async (input: TransactionInput & { customer_id: number }) => (await api.post<Transaction>('/transactions/credit', input)).data
export const createRepayment = async (input: TransactionInput & { customer_id: number }) => (await api.post<Transaction>('/transactions/repayment', input)).data

export function notifyDataChanged() {
  window.dispatchEvent(new CustomEvent('vyapaar:data-changed'))
}
