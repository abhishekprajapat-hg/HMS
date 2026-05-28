import { CheckCircle2, SearchCheck } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  BOOKING_STATUSES,
  getBookingStatusLabel,
  getPaymentStatusLabel,
  PAYMENT_STATUSES,
} from '../config/bookingStatuses'
import {
  checkRoomAvailability,
  createBooking,
} from '../services/bookingService'
import { fetchGuests } from '../services/guestService'
import { fetchRooms } from '../services/roomService'

const DEFAULT_FORM = {
  guest_id: '',
  room_id: '',
  check_in_date: '',
  check_out_date: '',
  adults: 1,
  children: 0,
  total_amount: '',
  discount: '',
  tax: '',
  final_amount: '',
  booking_status: 'pending',
  payment_status: 'pending',
}

function CreateBookingPage() {
  const navigate = useNavigate()

  const [guests, setGuests] = useState([])
  const [rooms, setRooms] = useState([])
  const [form, setForm] = useState(DEFAULT_FORM)
  const [availability, setAvailability] = useState(null)
  const [loadingOptions, setLoadingOptions] = useState(true)
  const [checkingAvailability, setCheckingAvailability] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')

  useEffect(() => {
    let isMounted = true

    async function loadOptions() {
      setLoadingOptions(true)
      setErrorMessage('')
      try {
        const [guestResponse, roomResponse] = await Promise.all([
          fetchGuests({ page: 1, limit: 100 }),
          fetchRooms({ page: 1, limit: 100 }),
        ])
        if (!isMounted) {
          return
        }
        setGuests(guestResponse.data || [])
        setRooms(roomResponse.data || [])
      } catch (error) {
        if (!isMounted) {
          return
        }
        setErrorMessage(error?.response?.data?.message || 'Unable to load guests/rooms.')
      } finally {
        if (isMounted) {
          setLoadingOptions(false)
        }
      }
    }

    loadOptions()
    return () => {
      isMounted = false
    }
  }, [])

  const computedFinalAmount = useMemo(() => {
    const total = Number(form.total_amount || 0)
    const discount = Number(form.discount || 0)
    const tax = Number(form.tax || 0)
    if (Number.isNaN(total) || Number.isNaN(discount) || Number.isNaN(tax)) {
      return 0
    }
    return total - discount + tax
  }, [form.total_amount, form.discount, form.tax])

  function handleChange(fieldName, value) {
    setForm((current) => ({
      ...current,
      [fieldName]: value,
    }))
  }

  async function handleAvailabilityCheck() {
    setErrorMessage('')
    setAvailability(null)

    if (!form.room_id || !form.check_in_date || !form.check_out_date) {
      setErrorMessage('Select room and date range before checking availability.')
      return
    }

    setCheckingAvailability(true)
    try {
      const response = await checkRoomAvailability({
        roomId: Number(form.room_id),
        checkInDate: form.check_in_date,
        checkOutDate: form.check_out_date,
      })
      setAvailability(response.data || null)
    } catch (error) {
      setErrorMessage(error?.response?.data?.message || 'Unable to check room availability.')
    } finally {
      setCheckingAvailability(false)
    }
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setSubmitting(true)
    setErrorMessage('')

    if (!form.guest_id || !form.room_id || !form.check_in_date || !form.check_out_date) {
      setSubmitting(false)
      setErrorMessage('Please fill required booking fields.')
      return
    }

    try {
      const availabilityResponse = await checkRoomAvailability({
        roomId: Number(form.room_id),
        checkInDate: form.check_in_date,
        checkOutDate: form.check_out_date,
      })

      if (!availabilityResponse.data?.available) {
        setAvailability(availabilityResponse.data)
        setSubmitting(false)
        setErrorMessage('Room is not available for selected dates.')
        return
      }

      const payload = {
        guest_id: Number(form.guest_id),
        room_id: Number(form.room_id),
        check_in_date: form.check_in_date,
        check_out_date: form.check_out_date,
        adults: Number(form.adults || 1),
        children: Number(form.children || 0),
        total_amount: Number(form.total_amount || 0),
        discount: Number(form.discount || 0),
        tax: Number(form.tax || 0),
        final_amount:
          form.final_amount === '' ? computedFinalAmount : Number(form.final_amount || 0),
        booking_status: form.booking_status,
        payment_status: form.payment_status,
      }

      const response = await createBooking(payload)
      navigate(`/bookings/${response.data.id}`)
    } catch (error) {
      setErrorMessage(error?.response?.data?.message || 'Unable to create booking.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <main className="w-full space-y-5 p-4 md:p-6">
      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="flex justify-end">
          <Link
            to="/bookings"
            className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            Bookings
          </Link>
        </div>
      </section>

      {errorMessage ? (
        <section className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {errorMessage}
        </section>
      ) : null}

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        {loadingOptions ? (
          <p className="text-sm text-slate-500">Loading guests and rooms...</p>
        ) : (
          <form className="space-y-4" onSubmit={handleSubmit}>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <label className="space-y-1 text-sm">
                <span className="font-semibold text-slate-700">Guest</span>
                <select
                  value={form.guest_id}
                  onChange={(event) => handleChange('guest_id', event.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2"
                  required
                >
                  <option value="">Select guest</option>
                  {guests.map((guest) => (
                    <option key={guest.id} value={guest.id}>
                      {guest.fullName} ({guest.phone || guest.email || 'no contact'})
                    </option>
                  ))}
                </select>
              </label>

              <label className="space-y-1 text-sm">
                <span className="font-semibold text-slate-700">Room</span>
                <select
                  value={form.room_id}
                  onChange={(event) => handleChange('room_id', event.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2"
                  required
                >
                  <option value="">Select room</option>
                  {rooms.map((room) => (
                    <option key={room.id} value={room.id}>
                      {room.roomNumber} ({room.roomTypeName}) - {room.status}
                    </option>
                  ))}
                </select>
              </label>

              <label className="space-y-1 text-sm">
                <span className="font-semibold text-slate-700">Check In</span>
                <input
                  type="date"
                  value={form.check_in_date}
                  onChange={(event) => handleChange('check_in_date', event.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2"
                  required
                />
              </label>

              <label className="space-y-1 text-sm">
                <span className="font-semibold text-slate-700">Check Out</span>
                <input
                  type="date"
                  value={form.check_out_date}
                  onChange={(event) => handleChange('check_out_date', event.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2"
                  required
                />
              </label>

              <label className="space-y-1 text-sm">
                <span className="font-semibold text-slate-700">Adults</span>
                <input
                  type="number"
                  min={1}
                  value={form.adults}
                  onChange={(event) => handleChange('adults', event.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2"
                />
              </label>

              <label className="space-y-1 text-sm">
                <span className="font-semibold text-slate-700">Children</span>
                <input
                  type="number"
                  min={0}
                  value={form.children}
                  onChange={(event) => handleChange('children', event.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2"
                />
              </label>

              <label className="space-y-1 text-sm">
                <span className="font-semibold text-slate-700">Total Amount</span>
                <input
                  type="number"
                  min={0}
                  value={form.total_amount}
                  onChange={(event) => handleChange('total_amount', event.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2"
                />
              </label>

              <label className="space-y-1 text-sm">
                <span className="font-semibold text-slate-700">Discount</span>
                <input
                  type="number"
                  min={0}
                  value={form.discount}
                  onChange={(event) => handleChange('discount', event.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2"
                />
              </label>

              <label className="space-y-1 text-sm">
                <span className="font-semibold text-slate-700">Tax</span>
                <input
                  type="number"
                  min={0}
                  value={form.tax}
                  onChange={(event) => handleChange('tax', event.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2"
                />
              </label>

              <label className="space-y-1 text-sm">
                <span className="font-semibold text-slate-700">Final Amount</span>
                <input
                  type="number"
                  min={0}
                  value={form.final_amount}
                  onChange={(event) => handleChange('final_amount', event.target.value)}
                  placeholder={`Auto: ${computedFinalAmount}`}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2"
                />
              </label>

              <label className="space-y-1 text-sm">
                <span className="font-semibold text-slate-700">Booking Status</span>
                <select
                  value={form.booking_status}
                  onChange={(event) => handleChange('booking_status', event.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2"
                >
                  {BOOKING_STATUSES.map((status) => (
                    <option key={status} value={status}>
                      {getBookingStatusLabel(status)}
                    </option>
                  ))}
                </select>
              </label>

              <label className="space-y-1 text-sm">
                <span className="font-semibold text-slate-700">Payment Status</span>
                <select
                  value={form.payment_status}
                  onChange={(event) => handleChange('payment_status', event.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2"
                >
                  {PAYMENT_STATUSES.map((status) => (
                    <option key={status} value={status}>
                      {getPaymentStatusLabel(status)}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm font-semibold text-slate-700">Availability Checker</p>
                <button
                  type="button"
                  onClick={handleAvailabilityCheck}
                  disabled={checkingAvailability}
                  className="inline-flex items-center gap-2 rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-60"
                >
                  <SearchCheck size={16} />
                  {checkingAvailability ? 'Checking...' : 'Check Availability'}
                </button>
              </div>

              {availability ? (
                <div className="mt-3">
                  {availability.available ? (
                    <p className="inline-flex items-center gap-2 rounded-lg bg-slate-100 px-3 py-2 text-sm font-semibold text-black">
                      <CheckCircle2 size={16} />
                      Room is available for selected dates.
                    </p>
                  ) : (
                    <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
                      <p className="font-semibold">Room is not available for selected dates.</p>
                      {availability.conflicts?.length ? (
                        <ul className="mt-2 list-disc pl-4">
                          {availability.conflicts.map((conflict) => (
                            <li key={conflict.id}>
                              {conflict.bookingCode}: {conflict.checkInDate} to {conflict.checkOutDate} (
                              {conflict.bookingStatus})
                            </li>
                          ))}
                        </ul>
                      ) : null}
                    </div>
                  )}
                </div>
              ) : null}
            </div>

            <div className="flex flex-wrap justify-end gap-2">
              <button
                type="submit"
                disabled={submitting}
                className="rounded-lg bg-black px-4 py-2 text-sm font-semibold text-white hover:bg-slate-900 disabled:opacity-60"
              >
                {submitting ? 'Creating...' : 'Create Booking'}
              </button>
            </div>
          </form>
        )}
      </section>
    </main>
  )
}

export default CreateBookingPage
