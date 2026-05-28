import { Activity, ArrowLeft, BedDouble, Building2 } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { getRoomStatusBadgeClass, getRoomStatusLabel } from '../config/roomStatuses'
import { fetchRoom } from '../services/roomService'

function formatDate(value) {
  if (!value) {
    return '-'
  }

  const date = new Date(value)
  if (Number.isNaN(date.getTime())) {
    return '-'
  }

  return date.toLocaleString('en-GB')
}

function RoomDetailPage() {
  const { roomId } = useParams()
  const [room, setRoom] = useState(null)
  const [loading, setLoading] = useState(true)
  const [errorMessage, setErrorMessage] = useState('')

  useEffect(() => {
    let isMounted = true

    async function loadRoom() {
      setLoading(true)
      setErrorMessage('')

      try {
        const response = await fetchRoom(roomId)
        if (!isMounted) {
          return
        }
        setRoom(response.data || null)
      } catch (error) {
        if (!isMounted) {
          return
        }
        setErrorMessage(error?.response?.data?.message || 'Unable to load room details.')
      } finally {
        if (isMounted) {
          setLoading(false)
        }
      }
    }

    loadRoom()

    return () => {
      isMounted = false
    }
  }, [roomId])

  return (
    <main className="w-full space-y-5 p-4 md:p-6">
      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="flex justify-end">
          <Link
            to="/rooms"
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            <ArrowLeft size={16} />
            Back to Rooms
          </Link>
        </div>
      </section>

      {errorMessage ? (
        <section className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {errorMessage}
        </section>
      ) : null}

      {loading ? (
        <section className="rounded-2xl border border-slate-200 bg-white p-5 text-sm text-slate-500 shadow-sm">
          Loading room details...
        </section>
      ) : room ? (
        <>
          <section className="grid grid-cols-1 gap-5 md:grid-cols-2">
            <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="mb-4 overflow-hidden rounded-xl border border-slate-200 bg-slate-100">
                {room.imageUrl ? (
                  <img
                    src={room.imageUrl}
                    alt=""
                    className="h-56 w-full object-cover"
                  />
                ) : (
                  <div className="flex h-56 w-full items-center justify-center text-sm text-slate-400">
                    No room photo added
                  </div>
                )}
              </div>

              <div className="mb-4 flex items-center gap-2">
                <BedDouble size={18} className="text-black" />
                <h2 className="text-lg font-semibold text-slate-900">
                  Room #{room.roomNumber}
                </h2>
              </div>

              <div className="space-y-2 text-sm text-slate-600">
                <p>
                  <strong>Room Type:</strong> {room.roomTypeName}
                </p>
                <p>
                  <strong>Floor:</strong>{' '}
                  {room.floorNo === null || room.floorNo === undefined ? '-' : room.floorNo}
                </p>
                <p>
                  <strong>Capacity:</strong> {room.capacity}
                </p>
                <p>
                  <strong>Status:</strong>{' '}
                  <span
                    className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${getRoomStatusBadgeClass(
                      room.status,
                    )}`}
                  >
                    {getRoomStatusLabel(room.status)}
                  </span>
                </p>
                <p>
                  <strong>Notes:</strong> {room.notes || '-'}
                </p>
              </div>
            </article>

            <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="mb-4 flex items-center gap-2">
                <Activity size={18} className="text-indigo-600" />
                <h2 className="text-lg font-semibold text-slate-900">Booking Activity</h2>
              </div>

              <div className="space-y-2 text-sm text-slate-600">
                <p>
                  <strong>Total Bookings:</strong> {room.bookingStats?.totalBookings ?? 0}
                </p>
                <p>
                  <strong>Active Bookings:</strong> {room.bookingStats?.activeBookings ?? 0}
                </p>
                <p>
                  <strong>Created At:</strong> {formatDate(room.createdAt)}
                </p>
                <p>
                  <strong>Updated At:</strong> {formatDate(room.updatedAt)}
                </p>
              </div>
            </article>
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="mb-3 flex items-center gap-2">
              <Building2 size={18} className="text-slate-700" />
              <h3 className="text-base font-semibold text-slate-900">Room Type Details</h3>
            </div>

            <div className="grid grid-cols-1 gap-3 text-sm text-slate-600 md:grid-cols-3">
              <p>
                <strong>Name:</strong> {room.roomType?.name || '-'}
              </p>
              <p>
                <strong>Base Price:</strong> INR {room.roomType?.basePrice ?? 0}
              </p>
              <p>
                <strong>Max Occupancy:</strong> {room.roomType?.maxOccupancy ?? '-'}
              </p>
              <p className="md:col-span-3">
                <strong>Description:</strong> {room.roomType?.description || '-'}
              </p>
            </div>
          </section>
        </>
      ) : (
        <section className="rounded-2xl border border-slate-200 bg-white p-5 text-sm text-slate-500 shadow-sm">
          Room not found.
        </section>
      )}
    </main>
  )
}

export default RoomDetailPage
