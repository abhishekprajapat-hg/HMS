import { ArrowLeft, Printer, ReceiptText } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  getPaymentStatusBadgeClass,
  getPaymentStatusLabel,
} from '../config/bookingStatuses'
import { fetchInvoiceByBookingId } from '../services/paymentService'

const INR_FORMATTER = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 2,
})

function formatDateOnly(value) {
  if (!value) {
    return '-'
  }
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) {
    return '-'
  }
  return date.toLocaleDateString('en-GB')
}

function getInvoiceStatusBadgeClass(status) {
  const normalized = String(status || '').toLowerCase()
  if (normalized === 'paid') {
    return 'bg-slate-100 text-black'
  }
  if (normalized === 'overdue') {
    return 'bg-rose-100 text-rose-700'
  }
  if (normalized === 'cancelled') {
    return 'bg-slate-200 text-slate-700'
  }
  return 'bg-amber-100 text-amber-700'
}

function getInvoiceStatusLabel(status) {
  const normalized = String(status || '').toLowerCase()
  if (!normalized) {
    return 'Unknown'
  }
  return normalized.replace('_', ' ')
}

function InvoicePage() {
  const { bookingId } = useParams()

  const [invoice, setInvoice] = useState(null)
  const [loading, setLoading] = useState(true)
  const [errorMessage, setErrorMessage] = useState('')

  useEffect(() => {
    let isMounted = true

    async function loadInvoice() {
      setLoading(true)
      setErrorMessage('')

      try {
        const response = await fetchInvoiceByBookingId(bookingId)
        if (!isMounted) {
          return
        }
        setInvoice(response.data || null)
      } catch (error) {
        if (!isMounted) {
          return
        }
        setErrorMessage(error?.response?.data?.message || 'Unable to fetch invoice.')
      } finally {
        if (isMounted) {
          setLoading(false)
        }
      }
    }

    loadInvoice()
    return () => {
      isMounted = false
    }
  }, [bookingId])

  const lineItems = useMemo(() => {
    if (!invoice) {
      return []
    }

    return [
      {
        label: `Room Charges (${invoice.stay?.nights || 0} nights x ${INR_FORMATTER.format(
          Number(invoice.stay?.nightlyRate || 0),
        )})`,
        amount: Number(invoice.charges?.roomCharges || 0),
      },
      {
        label: 'Service Charges',
        amount: Number(invoice.charges?.serviceCharges || 0),
      },
      {
        label: 'Tax',
        amount: Number(invoice.charges?.taxAmount || 0),
      },
      {
        label: 'Discount',
        amount: -Number(invoice.charges?.discountAmount || 0),
      },
    ]
  }, [invoice])

  return (
    <main className="w-full space-y-5 p-4 md:p-6 print:max-w-none print:p-0">
      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm print:hidden">
        <div className="flex flex-wrap justify-end gap-2">
          <Link
            to={`/bookings/${bookingId}/payments`}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            <ArrowLeft size={16} />
            Payments
          </Link>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-3 py-2 text-sm font-semibold text-white hover:bg-slate-800"
          >
            <Printer size={16} />
            Print Invoice
          </button>
        </div>
      </section>

      {errorMessage ? (
        <section className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 print:hidden">
          {errorMessage}
        </section>
      ) : null}

      {loading ? (
        <section className="rounded-2xl border border-slate-200 bg-white p-5 text-sm text-slate-500 shadow-sm print:hidden">
          Loading invoice...
        </section>
      ) : invoice ? (
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm print:rounded-none print:border-none print:shadow-none">
          <div className="flex flex-col gap-4 border-b border-slate-200 pb-5 md:flex-row md:items-start md:justify-between">
            <div>
              <p className="inline-flex items-center gap-2 text-sm font-semibold uppercase tracking-wide text-slate-500">
                <ReceiptText size={16} />
                Hotel CRM Invoice
              </p>
              <h2 className="mt-2 text-2xl font-bold text-slate-900">{invoice.invoiceNumber}</h2>
              <p className="mt-1 text-sm text-slate-500">Booking #{invoice.booking?.id}</p>
            </div>
            <div className="space-y-2 text-sm">
              <span
                className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${getInvoiceStatusBadgeClass(
                  invoice.invoiceStatus,
                )}`}
              >
                {getInvoiceStatusLabel(invoice.invoiceStatus)}
              </span>
              <div className="text-slate-600">
                <p>
                  <strong>Issued:</strong> {formatDateOnly(invoice.issuedDate)}
                </p>
                <p>
                  <strong>Due:</strong> {formatDateOnly(invoice.dueDate)}
                </p>
                <p>
                  <strong>Payment:</strong>{' '}
                  <span
                    className={`inline-flex rounded-full px-2 py-0.5 text-xs font-semibold ${getPaymentStatusBadgeClass(
                      invoice.booking?.paymentStatus,
                    )}`}
                  >
                    {getPaymentStatusLabel(invoice.booking?.paymentStatus)}
                  </span>
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 border-b border-slate-200 py-5 md:grid-cols-2">
            <article>
              <h3 className="text-sm font-semibold uppercase tracking-wide text-slate-500">
                Billed To
              </h3>
              <p className="mt-2 font-semibold text-slate-900">{invoice.booking?.guestName}</p>
              <p className="text-sm text-slate-600">{invoice.booking?.guestEmail || '-'}</p>
              <p className="text-sm text-slate-600">{invoice.booking?.guestPhone || '-'}</p>
            </article>
            <article>
              <h3 className="text-sm font-semibold uppercase tracking-wide text-slate-500">
                Stay Details
              </h3>
              <p className="mt-2 text-sm text-slate-700">
                <strong>Booking Code:</strong> {invoice.booking?.bookingCode}
              </p>
              <p className="text-sm text-slate-700">
                <strong>Room:</strong> {invoice.booking?.roomNumber} ({invoice.booking?.roomTypeName || 'Room'})
              </p>
              <p className="text-sm text-slate-700">
                <strong>Check In:</strong> {formatDateOnly(invoice.booking?.checkInDate)}
              </p>
              <p className="text-sm text-slate-700">
                <strong>Check Out:</strong> {formatDateOnly(invoice.booking?.checkOutDate)}
              </p>
            </article>
          </div>

          <div className="overflow-x-auto py-5">
            <table className="min-w-full divide-y divide-slate-200 text-left">
              <thead>
                <tr className="text-xs uppercase text-slate-500">
                  <th className="px-3 py-2">Description</th>
                  <th className="px-3 py-2 text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {lineItems.map((item) => (
                  <tr key={item.label}>
                    <td className="px-3 py-2 text-slate-700">{item.label}</td>
                    <td className="px-3 py-2 text-right text-slate-900">
                      {INR_FORMATTER.format(item.amount)}
                    </td>
                  </tr>
                ))}
                <tr>
                  <td className="px-3 py-2 text-right font-semibold text-slate-900">Final Amount</td>
                  <td className="px-3 py-2 text-right font-semibold text-slate-900">
                    {INR_FORMATTER.format(Number(invoice.charges?.finalAmount || 0))}
                  </td>
                </tr>
                <tr>
                  <td className="px-3 py-2 text-right font-semibold text-black">Paid Amount</td>
                  <td className="px-3 py-2 text-right font-semibold text-black">
                    {INR_FORMATTER.format(Number(invoice.charges?.paidAmount || 0))}
                  </td>
                </tr>
                <tr>
                  <td className="px-3 py-2 text-right font-semibold text-amber-700">Balance Due</td>
                  <td className="px-3 py-2 text-right font-semibold text-amber-700">
                    {INR_FORMATTER.format(Number(invoice.charges?.balanceDue || 0))}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          <div className="border-t border-slate-200 pt-4 text-xs text-slate-500">
            <p>{invoice.notes || 'Thank you for staying with us.'}</p>
          </div>
        </section>
      ) : (
        <section className="rounded-2xl border border-slate-200 bg-white p-5 text-sm text-slate-500 shadow-sm print:hidden">
          Invoice not found.
        </section>
      )}
    </main>
  )
}

export default InvoicePage
