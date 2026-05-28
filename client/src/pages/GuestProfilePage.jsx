import { Crown, History, MessageSquareText, SlidersHorizontal } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  addGuestNote,
  addGuestPreference,
  fetchGuestBookingHistory,
  fetchGuestProfile,
  setGuestVipStatus,
} from '../services/guestService'

function formatDate(value) {
  if (!value) {
    return '-'
  }
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) {
    return '-'
  }
  return date.toLocaleDateString('en-GB')
}

function GuestProfilePage() {
  const { guestId } = useParams()
  const navigate = useNavigate()
  const [guest, setGuest] = useState(null)
  const [bookingHistory, setBookingHistory] = useState([])
  const [preferences, setPreferences] = useState([])
  const [notes, setNotes] = useState([])
  const [loading, setLoading] = useState(true)
  const [errorMessage, setErrorMessage] = useState('')
  const [preferenceForm, setPreferenceForm] = useState({
    preferenceKey: '',
    preferenceValue: '',
  })
  const [noteForm, setNoteForm] = useState({ note: '' })

  useEffect(() => {
    let isMounted = true

    async function loadGuestProfile() {
      setLoading(true)
      setErrorMessage('')

      try {
        const [profileResponse, bookingsResponse] = await Promise.all([
          fetchGuestProfile(guestId),
          fetchGuestBookingHistory(guestId),
        ])

        if (!isMounted) {
          return
        }

        setGuest(profileResponse.data || null)
        setPreferences(profileResponse.data?.preferences || [])
        setNotes(profileResponse.data?.notes || [])
        setBookingHistory(bookingsResponse.data || [])
      } catch (error) {
        if (!isMounted) {
          return
        }
        setErrorMessage(error?.response?.data?.message || 'Unable to load guest profile.')
      } finally {
        if (isMounted) {
          setLoading(false)
        }
      }
    }

    loadGuestProfile()
    return () => {
      isMounted = false
    }
  }, [guestId])

  async function handleVipToggle() {
    if (!guest) {
      return
    }

    try {
      const response = await setGuestVipStatus(guestId, !guest.isVip)
      setGuest((currentGuest) => ({
        ...currentGuest,
        ...response.data,
      }))
    } catch (error) {
      setErrorMessage(error?.response?.data?.message || 'Unable to update VIP status.')
    }
  }

  async function handlePreferenceSubmit(event) {
    event.preventDefault()
    try {
      const response = await addGuestPreference(guestId, preferenceForm)
      setPreferences(response.data || [])
      setPreferenceForm({ preferenceKey: '', preferenceValue: '' })
    } catch (error) {
      setErrorMessage(error?.response?.data?.message || 'Unable to save preference.')
    }
  }

  async function handleNoteSubmit(event) {
    event.preventDefault()
    try {
      const response = await addGuestNote(guestId, noteForm)
      setNotes(response.data || [])
      setNoteForm({ note: '' })
    } catch (error) {
      setErrorMessage(error?.response?.data?.message || 'Unable to save note.')
    }
  }

  return (
    <main className="w-full space-y-5 p-4 md:p-6">
      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="flex flex-wrap justify-end gap-2">
          <Link
            to="/guests"
            className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            Guest List
          </Link>
          <button
            type="button"
            onClick={() => navigate(`/guests/${guestId}/edit`)}
            className="rounded-lg bg-slate-900 px-3 py-2 text-sm font-semibold text-white hover:bg-slate-800"
          >
            Edit Profile
          </button>
        </div>
      </section>

      {errorMessage ? (
        <section className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {errorMessage}
        </section>
      ) : null}

      {loading ? (
        <section className="rounded-2xl border border-slate-200 bg-white p-5 text-sm text-slate-500 shadow-sm">
          Loading guest profile...
        </section>
      ) : guest ? (
        <>
          <section className="grid grid-cols-1 gap-5 xl:grid-cols-3">
            <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm xl:col-span-2">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h2 className="text-xl font-bold text-slate-900">{guest.fullName}</h2>
                  <p className="text-sm text-slate-500">
                    {guest.email || '-'} | {guest.phone || '-'}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={handleVipToggle}
                  className={`inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-sm font-semibold ${
                    guest.isVip
                      ? 'bg-amber-100 text-amber-700'
                      : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  <Crown size={14} />
                  {guest.isVip ? 'VIP Guest' : 'Mark VIP'}
                </button>
              </div>

              <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
                <p className="text-sm text-slate-600">
                  <strong>Status:</strong> {guest.status}
                </p>
                <p className="text-sm text-slate-600">
                  <strong>Nationality:</strong> {guest.nationality || '-'}
                </p>
                <p className="text-sm text-slate-600">
                  <strong>Date Of Birth:</strong> {formatDate(guest.dateOfBirth)}
                </p>
                <p className="text-sm text-slate-600">
                  <strong>Gender:</strong> {guest.gender || '-'}
                </p>
                <p className="text-sm text-slate-600">
                  <strong>Document:</strong>{' '}
                  {guest.idDocumentType && guest.idDocumentNumber
                    ? `${guest.idDocumentType} - ${guest.idDocumentNumber}`
                    : '-'}
                </p>
                <p className="text-sm text-slate-600">
                  <strong>VIP Since:</strong> {formatDate(guest.vipSince)}
                </p>
              </div>

              <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm text-slate-600">
                <p className="font-semibold text-slate-700">Address</p>
                <p className="mt-1">
                  {[guest.addressLine1, guest.addressLine2, guest.city, guest.state, guest.country, guest.postalCode]
                    .filter(Boolean)
                    .join(', ') || '-'}
                </p>
              </div>
            </article>

            <article className="space-y-5">
              <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                <div className="mb-3 flex items-center gap-2">
                  <SlidersHorizontal size={16} className="text-black" />
                  <h3 className="text-sm font-semibold text-slate-900">Guest Preferences</h3>
                </div>
                <form className="space-y-2" onSubmit={handlePreferenceSubmit}>
                  <input
                    type="text"
                    value={preferenceForm.preferenceKey}
                    onChange={(event) =>
                      setPreferenceForm((current) => ({
                        ...current,
                        preferenceKey: event.target.value,
                      }))
                    }
                    placeholder="Preference key"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    required
                  />
                  <input
                    type="text"
                    value={preferenceForm.preferenceValue}
                    onChange={(event) =>
                      setPreferenceForm((current) => ({
                        ...current,
                        preferenceValue: event.target.value,
                      }))
                    }
                    placeholder="Preference value"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    required
                  />
                  <button
                    type="submit"
                    className="w-full rounded-lg bg-black px-3 py-2 text-sm font-semibold text-white hover:bg-slate-900"
                  >
                    Save Preference
                  </button>
                </form>
                <div className="mt-3 space-y-2">
                  {preferences.length ? (
                    preferences.map((item) => (
                      <div
                        key={item.id}
                        className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-600"
                      >
                        <p className="font-semibold text-slate-800">{item.key}</p>
                        <p>{item.value}</p>
                      </div>
                    ))
                  ) : (
                    <p className="text-xs text-slate-500">No preferences saved yet.</p>
                  )}
                </div>
              </section>

              <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                <div className="mb-3 flex items-center gap-2">
                  <MessageSquareText size={16} className="text-indigo-600" />
                  <h3 className="text-sm font-semibold text-slate-900">Internal Staff Notes</h3>
                </div>
                <form className="space-y-2" onSubmit={handleNoteSubmit}>
                  <textarea
                    value={noteForm.note}
                    onChange={(event) => setNoteForm({ note: event.target.value })}
                    placeholder="Add internal note"
                    className="h-24 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    required
                  />
                  <button
                    type="submit"
                    className="w-full rounded-lg bg-indigo-600 px-3 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
                  >
                    Save Note
                  </button>
                </form>
                <div className="mt-3 space-y-2">
                  {notes.length ? (
                    notes.map((item) => (
                      <div
                        key={item.id}
                        className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-600"
                      >
                        <p>{item.note}</p>
                        <p className="mt-1 text-[11px] text-slate-500">
                          {item.staffName || 'Staff'} | {formatDate(item.createdAt)}
                        </p>
                      </div>
                    ))
                  ) : (
                    <p className="text-xs text-slate-500">No staff notes added yet.</p>
                  )}
                </div>
              </section>
            </article>
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="mb-3 flex items-center gap-2">
              <History size={16} className="text-black" />
              <h3 className="text-base font-semibold text-slate-900">Booking History</h3>
            </div>
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200 text-left">
                <thead>
                  <tr className="text-xs uppercase text-slate-500">
                    <th className="px-3 py-3">Booking Code</th>
                    <th className="px-3 py-3">Room</th>
                    <th className="px-3 py-3">Check-In</th>
                    <th className="px-3 py-3">Check-Out</th>
                    <th className="px-3 py-3">Status</th>
                    <th className="px-3 py-3">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {bookingHistory.length ? (
                    bookingHistory.map((booking) => (
                      <tr key={booking.id} className="hover:bg-slate-50">
                        <td className="px-3 py-3 font-semibold text-slate-900">
                          {booking.bookingCode}
                        </td>
                        <td className="px-3 py-3 text-slate-600">{booking.roomNumber}</td>
                        <td className="px-3 py-3 text-slate-600">{formatDate(booking.checkInDate)}</td>
                        <td className="px-3 py-3 text-slate-600">{formatDate(booking.checkOutDate)}</td>
                        <td className="px-3 py-3">
                          <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold capitalize text-slate-700">
                            {booking.status}
                          </span>
                        </td>
                        <td className="px-3 py-3 text-slate-600">{booking.totalAmount}</td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={6} className="px-3 py-6 text-center text-sm text-slate-500">
                        No booking history found for this guest.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </>
      ) : (
        <section className="rounded-2xl border border-slate-200 bg-white p-5 text-sm text-slate-500 shadow-sm">
          Guest profile not found.
        </section>
      )}
    </main>
  )
}

export default GuestProfilePage
