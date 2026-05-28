import { ArrowLeft, CircleDollarSign, FileText, PlusCircle } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  getPaymentStatusBadgeClass,
  getPaymentStatusLabel,
} from '../config/bookingStatuses'
import {
  getPaymentMethodLabel,
  PAYMENT_METHODS,
} from '../config/paymentMethods'
import {
  addBookingPayment,
  fetchBookingPaymentHistory,
} from '../services/paymentService'

const INR_FORMATTER = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 2,
})

const DEFAULT_PAYMENT_FORM = {
  amount: '',
  payment_method: 'cash',
  payment_date: '',
  transaction_reference: '',
  notes: '',
}

function formatDateTime(value) {
  if (!value) {
    return '-'
  }

  const date = new Date(value)
  if (Number.isNaN(date.getTime())) {
    return '-'
  }

  return date.toLocaleString('en-GB')
}

function BookingPaymentsPage() {
  const { bookingId } = useParams()

  const [invoice, setInvoice] = useState(null)
  const [payments, setPayments] = useState([])
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')
  const [form, setForm] = useState(DEFAULT_PAYMENT_FORM)

  const paymentSummary = useMemo(() => {
    if (!invoice) {
      return {
        paymentStatus: 'pending',
        finalAmount: 0,
        paidAmount: 0,
        balanceDue: 0,
      }
    }

    return {
      paymentStatus: invoice.booking?.paymentStatus || 'pending',
      finalAmount: Number(invoice.charges?.finalAmount || 0),
      paidAmount: Number(invoice.charges?.paidAmount || 0),
      balanceDue: Number(invoice.charges?.balanceDue || 0),
    }
  }, [invoice])

  useEffect(() => {
    let isMounted = true

    async function loadPaymentHistory() {
      setLoading(true)
      setErrorMessage('')

      try {
        const response = await fetchBookingPaymentHistory(bookingId)
        if (!isMounted) {
          return
        }

        setPayments(response.data?.payments || [])
        setInvoice(response.data?.invoice || null)
      } catch (error) {
        if (!isMounted) {
          return
        }
        setErrorMessage(error?.response?.data?.message || 'Unable to load payment history.')
      } finally {
        if (isMounted) {
          setLoading(false)
        }
      }
    }

    loadPaymentHistory()
    return () => {
      isMounted = false
    }
  }, [bookingId])

  function handleFormChange(fieldName, value) {
    setForm((currentForm) => ({
      ...currentForm,
      [fieldName]: value,
    }))
  }

  async function handlePaymentSubmit(event) {
    event.preventDefault()
    setSubmitting(true)
    setErrorMessage('')

    const numericAmount = Number(form.amount)
    if (Number.isNaN(numericAmount) || numericAmount <= 0) {
      setSubmitting(false)
      setErrorMessage('Enter a valid payment amount greater than zero.')
      return
    }

    try {
      const response = await addBookingPayment({
        booking_id: Number(bookingId),
        amount: numericAmount,
        payment_method: form.payment_method,
        payment_date: form.payment_date || undefined,
        transaction_reference: form.transaction_reference || undefined,
        notes: form.notes || undefined,
      })

      setPayments(response.data?.payments || [])
      setInvoice(response.data?.invoice || null)
      setForm(DEFAULT_PAYMENT_FORM)
    } catch (error) {
      setErrorMessage(error?.response?.data?.message || 'Unable to add payment.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <main className="w-full space-y-5 p-4 md:p-6">
      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="flex flex-wrap justify-end gap-2">
          <Link
            to={`/bookings/${bookingId}`}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            <ArrowLeft size={16} />
            Booking Detail
          </Link>
          <Link
            to={`/bookings/${bookingId}/invoice`}
            className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-3 py-2 text-sm font-semibold text-white hover:bg-slate-800"
          >
            <FileText size={16} />
            View Invoice
          </Link>
        </div>
      </section>

      {errorMessage ? (
        <section className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {errorMessage}
        </section>
      ) : null}

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <article className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Status</p>
          <span
            className={`mt-2 inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${getPaymentStatusBadgeClass(
              paymentSummary.paymentStatus,
            )}`}
          >
            {getPaymentStatusLabel(paymentSummary.paymentStatus)}
          </span>
        </article>
        <article className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Final Amount
          </p>
          <p className="mt-2 text-lg font-bold text-slate-900">
            {INR_FORMATTER.format(paymentSummary.finalAmount)}
          </p>
        </article>
        <article className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Paid</p>
          <p className="mt-2 text-lg font-bold text-black">
            {INR_FORMATTER.format(paymentSummary.paidAmount)}
          </p>
        </article>
        <article className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Balance</p>
          <p className="mt-2 text-lg font-bold text-amber-700">
            {INR_FORMATTER.format(paymentSummary.balanceDue)}
          </p>
        </article>
      </section>

      <section className="grid grid-cols-1 gap-5 xl:grid-cols-3">
        <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm xl:col-span-1">
          <div className="mb-4 flex items-center gap-2">
            <CircleDollarSign size={18} className="text-black" />
            <h2 className="text-lg font-semibold text-slate-900">Add Payment</h2>
          </div>

          <form className="space-y-3" onSubmit={handlePaymentSubmit}>
            <label className="block space-y-1 text-sm">
              <span className="font-semibold text-slate-700">Amount</span>
              <input
                type="number"
                min={0.01}
                step="0.01"
                value={form.amount}
                onChange={(event) => handleFormChange('amount', event.target.value)}
                placeholder="Enter amount"
                className="w-full rounded-lg border border-slate-300 px-3 py-2"
                required
              />
            </label>

            <label className="block space-y-1 text-sm">
              <span className="font-semibold text-slate-700">Payment Method</span>
              <select
                value={form.payment_method}
                onChange={(event) => handleFormChange('payment_method', event.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2"
              >
                {PAYMENT_METHODS.map((method) => (
                  <option key={method} value={method}>
                    {getPaymentMethodLabel(method)}
                  </option>
                ))}
              </select>
            </label>

            <label className="block space-y-1 text-sm">
              <span className="font-semibold text-slate-700">Payment Date (optional)</span>
              <input
                type="datetime-local"
                value={form.payment_date}
                onChange={(event) => handleFormChange('payment_date', event.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2"
              />
            </label>

            <label className="block space-y-1 text-sm">
              <span className="font-semibold text-slate-700">Transaction Ref (optional)</span>
              <input
                type="text"
                value={form.transaction_reference}
                onChange={(event) =>
                  handleFormChange('transaction_reference', event.target.value)
                }
                placeholder="Txn / UTR / Ref ID"
                className="w-full rounded-lg border border-slate-300 px-3 py-2"
              />
            </label>

            <label className="block space-y-1 text-sm">
              <span className="font-semibold text-slate-700">Notes (optional)</span>
              <textarea
                value={form.notes}
                onChange={(event) => handleFormChange('notes', event.target.value)}
                className="h-20 w-full rounded-lg border border-slate-300 px-3 py-2"
                placeholder="Add short note"
              />
            </label>

            <button
              type="submit"
              disabled={submitting}
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-black px-4 py-2 text-sm font-semibold text-white hover:bg-slate-900 disabled:opacity-60"
            >
              <PlusCircle size={16} />
              {submitting ? 'Adding Payment...' : 'Add Payment'}
            </button>
          </form>
        </article>

        <article className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm xl:col-span-2">
          <div className="border-b border-slate-200 px-5 py-4">
            <h2 className="text-lg font-semibold text-slate-900">Payment History</h2>
            <p className="text-sm text-slate-500">All payment records for booking #{bookingId}</p>
          </div>

          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left">
              <thead>
                <tr className="text-xs uppercase text-slate-500">
                  <th className="px-4 py-3">Payment ID</th>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3">Method</th>
                  <th className="px-4 py-3">Amount</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Reference</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {loading ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-10 text-center text-slate-500">
                      Loading payments...
                    </td>
                  </tr>
                ) : payments.length ? (
                  payments.map((payment) => (
                    <tr key={payment.id} className="hover:bg-slate-50">
                      <td className="px-4 py-3 font-semibold text-slate-900">#{payment.id}</td>
                      <td className="px-4 py-3 text-slate-600">{formatDateTime(payment.paymentDate)}</td>
                      <td className="px-4 py-3 text-slate-600">
                        {getPaymentMethodLabel(payment.paymentMethod)}
                      </td>
                      <td className="px-4 py-3 text-slate-900">
                        {INR_FORMATTER.format(Number(payment.amount || 0))}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${getPaymentStatusBadgeClass(
                            payment.status === 'paid' ? 'paid' : 'pending',
                          )}`}
                        >
                          {payment.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-slate-600">
                        {payment.transactionReference || '-'}
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={6} className="px-4 py-10 text-center text-slate-500">
                      No payment history available yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </article>
      </section>
    </main>
  )
}

export default BookingPaymentsPage
