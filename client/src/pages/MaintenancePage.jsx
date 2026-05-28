import { LoaderCircle, Settings2, Wrench } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  getMaintenanceCategoryLabel,
  getMaintenancePriorityLabel,
  getMaintenanceStatusBadgeClass,
  getMaintenanceStatusLabel,
  MAINTENANCE_CATEGORIES,
  MAINTENANCE_PRIORITIES,
} from '../config/maintenanceConfig'
import {
  createMaintenanceRequest,
  fetchMaintenanceRequests,
  fetchMaintenanceStaffOptions,
  updateMaintenanceRequestStatus,
} from '../services/maintenanceService'
import { fetchRooms } from '../services/roomService'

const DEFAULT_FORM = {
  room_id: '',
  issue_category: 'other',
  priority: 'medium',
  description: '',
  assigned_to_user_id: '',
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

function MaintenancePage() {
  const [requests, setRequests] = useState([])
  const [staffOptions, setStaffOptions] = useState([])
  const [rooms, setRooms] = useState([])
  const [form, setForm] = useState(DEFAULT_FORM)
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [updatingRequestId, setUpdatingRequestId] = useState(null)
  const [errorMessage, setErrorMessage] = useState('')

  const summary = useMemo(() => {
    return requests.reduce(
      (accumulator, request) => {
        const normalizedStatus = String(request.status || '').toLowerCase()
        if (normalizedStatus === 'open') {
          accumulator.open += 1
        } else if (normalizedStatus === 'in_progress') {
          accumulator.inProgress += 1
        } else if (normalizedStatus === 'resolved') {
          accumulator.resolved += 1
        } else if (normalizedStatus === 'closed') {
          accumulator.closed += 1
        }
        return accumulator
      },
      { open: 0, inProgress: 0, resolved: 0, closed: 0 },
    )
  }, [requests])

  async function loadRequests() {
    const response = await fetchMaintenanceRequests({ page: 1, limit: 100 })
    setRequests(response.data || [])
  }

  useEffect(() => {
    let isMounted = true

    async function bootstrap() {
      setLoading(true)
      setErrorMessage('')

      try {
        const [staffResponse, roomsResponse] = await Promise.all([
          fetchMaintenanceStaffOptions(),
          fetchRooms({ page: 1, limit: 100 }),
        ])

        if (!isMounted) {
          return
        }

        setStaffOptions(staffResponse.data || [])
        setRooms(roomsResponse.data || [])
        await loadRequests()
      } catch (error) {
        if (!isMounted) {
          return
        }
        setErrorMessage(error?.response?.data?.message || 'Unable to load maintenance data.')
      } finally {
        if (isMounted) {
          setLoading(false)
        }
      }
    }

    bootstrap()
    return () => {
      isMounted = false
    }
  }, [])

  function handleFormChange(fieldName, value) {
    setForm((currentForm) => ({
      ...currentForm,
      [fieldName]: value,
    }))
  }

  async function handleCreateRequest(event) {
    event.preventDefault()
    setSubmitting(true)
    setErrorMessage('')

    if (!form.room_id || !form.description.trim()) {
      setSubmitting(false)
      setErrorMessage('Please select room and enter description.')
      return
    }

    try {
      await createMaintenanceRequest({
        room_id: Number(form.room_id),
        issue_category: form.issue_category,
        priority: form.priority,
        description: form.description.trim(),
        assigned_to_user_id: form.assigned_to_user_id
          ? Number(form.assigned_to_user_id)
          : undefined,
      })

      setForm(DEFAULT_FORM)
      await loadRequests()
    } catch (error) {
      setErrorMessage(error?.response?.data?.message || 'Unable to create maintenance request.')
    } finally {
      setSubmitting(false)
    }
  }

  async function handleAssignRequest(requestId, assignedToUserId) {
    setUpdatingRequestId(requestId)
    setErrorMessage('')
    try {
      await updateMaintenanceRequestStatus(requestId, {
        assigned_to_user_id: assignedToUserId ? Number(assignedToUserId) : null,
      })
      await loadRequests()
    } catch (error) {
      setErrorMessage(error?.response?.data?.message || 'Unable to assign maintenance request.')
    } finally {
      setUpdatingRequestId(null)
    }
  }

  async function handleUpdateStatus(requestId, status) {
    setUpdatingRequestId(requestId)
    setErrorMessage('')

    try {
      await updateMaintenanceRequestStatus(requestId, { status })
      await loadRequests()
    } catch (error) {
      setErrorMessage(error?.response?.data?.message || 'Unable to update maintenance status.')
    } finally {
      setUpdatingRequestId(null)
    }
  }

  return (
    <main className="w-full space-y-5 p-4 md:p-6">
      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="flex justify-end">
          <Link
            to="/housekeeping"
            className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            Housekeeping
          </Link>
        </div>
      </section>

      {errorMessage ? (
        <section className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {errorMessage}
        </section>
      ) : null}

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <article className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Open</p>
          <p className="mt-2 text-2xl font-bold text-amber-700">{summary.open}</p>
        </article>
        <article className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">In Progress</p>
          <p className="mt-2 text-2xl font-bold text-sky-700">{summary.inProgress}</p>
        </article>
        <article className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Resolved</p>
          <p className="mt-2 text-2xl font-bold text-black">{summary.resolved}</p>
        </article>
        <article className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Closed</p>
          <p className="mt-2 text-2xl font-bold text-slate-700">{summary.closed}</p>
        </article>
      </section>

      <section className="grid grid-cols-1 gap-5 xl:grid-cols-3">
        <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm xl:col-span-1">
          <div className="mb-4 flex items-center gap-2">
            <Wrench size={18} className="text-indigo-600" />
            <h2 className="text-lg font-semibold text-slate-900">New Request</h2>
          </div>

          <form className="space-y-3" onSubmit={handleCreateRequest}>
            <label className="block space-y-1 text-sm">
              <span className="font-semibold text-slate-700">Room</span>
              <select
                value={form.room_id}
                onChange={(event) => handleFormChange('room_id', event.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2"
                required
              >
                <option value="">Select room</option>
                {rooms.map((room) => (
                  <option key={room.id} value={room.id}>
                    {room.roomNumber} ({room.status})
                  </option>
                ))}
              </select>
            </label>

            <label className="block space-y-1 text-sm">
              <span className="font-semibold text-slate-700">Issue Category</span>
              <select
                value={form.issue_category}
                onChange={(event) => handleFormChange('issue_category', event.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2"
              >
                {MAINTENANCE_CATEGORIES.map((category) => (
                  <option key={category} value={category}>
                    {getMaintenanceCategoryLabel(category)}
                  </option>
                ))}
              </select>
            </label>

            <label className="block space-y-1 text-sm">
              <span className="font-semibold text-slate-700">Priority</span>
              <select
                value={form.priority}
                onChange={(event) => handleFormChange('priority', event.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2"
              >
                {MAINTENANCE_PRIORITIES.map((priority) => (
                  <option key={priority} value={priority}>
                    {getMaintenancePriorityLabel(priority)}
                  </option>
                ))}
              </select>
            </label>

            <label className="block space-y-1 text-sm">
              <span className="font-semibold text-slate-700">Assign Staff (optional)</span>
              <select
                value={form.assigned_to_user_id}
                onChange={(event) => handleFormChange('assigned_to_user_id', event.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2"
              >
                <option value="">Unassigned</option>
                {staffOptions.map((staff) => (
                  <option key={staff.id} value={staff.id}>
                    {staff.fullName} ({staff.role})
                  </option>
                ))}
              </select>
            </label>

            <label className="block space-y-1 text-sm">
              <span className="font-semibold text-slate-700">Description</span>
              <textarea
                value={form.description}
                onChange={(event) => handleFormChange('description', event.target.value)}
                className="h-24 w-full rounded-lg border border-slate-300 px-3 py-2"
                placeholder="Describe maintenance issue"
                required
              />
            </label>

            <button
              type="submit"
              disabled={submitting}
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
            >
              {submitting ? <LoaderCircle size={16} className="animate-spin" /> : <Settings2 size={16} />}
              {submitting ? 'Submitting...' : 'Create Request'}
            </button>
          </form>
        </article>

        <article className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm xl:col-span-2">
          <div className="border-b border-slate-200 px-5 py-4">
            <h2 className="text-lg font-semibold text-slate-900">Maintenance Requests</h2>
            <p className="text-sm text-slate-500">
              Update request status and assign staff from this list.
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left">
              <thead>
                <tr className="text-xs uppercase text-slate-500">
                  <th className="px-4 py-3">Request</th>
                  <th className="px-4 py-3">Room</th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">Priority</th>
                  <th className="px-4 py-3">Assigned</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {loading ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-10 text-center text-slate-500">
                      Loading maintenance requests...
                    </td>
                  </tr>
                ) : requests.length ? (
                  requests.map((request) => (
                    <tr key={request.id} className="hover:bg-slate-50">
                      <td className="px-4 py-3">
                        <p className="font-semibold text-slate-900">#{request.id}</p>
                        <p className="text-xs text-slate-500">{formatDateTime(request.reportedAt)}</p>
                      </td>
                      <td className="px-4 py-3 text-slate-700">{request.roomNumber || '-'}</td>
                      <td className="px-4 py-3 text-slate-700">
                        {getMaintenanceCategoryLabel(request.issueCategory)}
                      </td>
                      <td className="px-4 py-3 text-slate-700">
                        {getMaintenancePriorityLabel(request.priority)}
                      </td>
                      <td className="px-4 py-3">
                        <select
                          value={request.assignedToUserId || ''}
                          disabled={updatingRequestId === request.id}
                          onChange={(event) => handleAssignRequest(request.id, event.target.value)}
                          className="w-44 rounded-lg border border-slate-300 px-2 py-1 text-xs"
                        >
                          <option value="">Unassigned</option>
                          {staffOptions.map((staff) => (
                            <option key={staff.id} value={staff.id}>
                              {staff.fullName}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${getMaintenanceStatusBadgeClass(
                            request.status,
                          )}`}
                        >
                          {getMaintenanceStatusLabel(request.status)}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap gap-1">
                          {request.status === 'open' ? (
                            <button
                              type="button"
                              disabled={updatingRequestId === request.id}
                              onClick={() => handleUpdateStatus(request.id, 'in_progress')}
                              className="rounded border border-sky-200 px-2 py-1 text-xs font-semibold text-sky-700 hover:bg-sky-50 disabled:opacity-60"
                            >
                              Start
                            </button>
                          ) : null}
                          {['open', 'in_progress'].includes(request.status) ? (
                            <button
                              type="button"
                              disabled={updatingRequestId === request.id}
                              onClick={() => handleUpdateStatus(request.id, 'resolved')}
                              className="rounded border border-slate-300 px-2 py-1 text-xs font-semibold text-black hover:bg-slate-50 disabled:opacity-60"
                            >
                              Resolve
                            </button>
                          ) : null}
                          {request.status === 'resolved' ? (
                            <button
                              type="button"
                              disabled={updatingRequestId === request.id}
                              onClick={() => handleUpdateStatus(request.id, 'closed')}
                              className="rounded border border-slate-200 px-2 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60"
                            >
                              Close
                            </button>
                          ) : null}
                        </div>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={7} className="px-4 py-10 text-center text-slate-500">
                      No maintenance requests found.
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

export default MaintenancePage
