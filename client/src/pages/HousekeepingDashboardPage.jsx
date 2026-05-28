import { BedDouble, ClipboardCheck, LoaderCircle, Sparkles } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  getHousekeepingPriorityLabel,
  getHousekeepingStatusBadgeClass,
  getHousekeepingStatusLabel,
  getHousekeepingTaskTypeLabel,
  HOUSEKEEPING_PRIORITIES,
  HOUSEKEEPING_STATUSES,
  HOUSEKEEPING_TASK_TYPES,
} from '../config/housekeepingConfig'
import {
  assignHousekeepingTask,
  createHousekeepingTask,
  fetchHousekeepingDashboard,
  fetchHousekeepingStaffOptions,
  fetchHousekeepingTasks,
  updateHousekeepingTaskStatus,
} from '../services/housekeepingService'
import { fetchRooms } from '../services/roomService'

const DEFAULT_TASK_FORM = {
  room_id: '',
  booking_id: '',
  task_type: 'cleaning',
  priority: 'medium',
  status: 'pending',
  scheduled_for: '',
  assigned_to_user_id: '',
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

function HousekeepingDashboardPage() {
  const [summary, setSummary] = useState({
    pending: 0,
    inProgress: 0,
    completed: 0,
    cancelled: 0,
    roomsInCleaning: 0,
  })
  const [tasks, setTasks] = useState([])
  const [staffOptions, setStaffOptions] = useState([])
  const [rooms, setRooms] = useState([])
  const [form, setForm] = useState(DEFAULT_TASK_FORM)
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [updatingTaskId, setUpdatingTaskId] = useState(null)
  const [errorMessage, setErrorMessage] = useState('')

  async function loadDashboardAndTasks() {
    const [dashboardResponse, tasksResponse] = await Promise.all([
      fetchHousekeepingDashboard(),
      fetchHousekeepingTasks({ page: 1, limit: 100 }),
    ])

    setSummary(dashboardResponse.data?.summary || {})
    setTasks(tasksResponse.data || [])
  }

  useEffect(() => {
    let isMounted = true

    async function bootstrap() {
      setLoading(true)
      setErrorMessage('')

      try {
        const [staffResponse, roomsResponse] = await Promise.all([
          fetchHousekeepingStaffOptions(),
          fetchRooms({ page: 1, limit: 100 }),
        ])

        if (!isMounted) {
          return
        }

        setStaffOptions(staffResponse.data || [])
        setRooms(roomsResponse.data || [])
        await loadDashboardAndTasks()
      } catch (error) {
        if (!isMounted) {
          return
        }
        setErrorMessage(error?.response?.data?.message || 'Unable to load housekeeping data.')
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

  async function handleCreateTask(event) {
    event.preventDefault()
    setSubmitting(true)
    setErrorMessage('')

    if (!form.room_id) {
      setSubmitting(false)
      setErrorMessage('Please select a room.')
      return
    }

    try {
      await createHousekeepingTask({
        room_id: Number(form.room_id),
        booking_id: form.booking_id ? Number(form.booking_id) : undefined,
        task_type: form.task_type,
        priority: form.priority,
        status: form.status,
        scheduled_for: form.scheduled_for || undefined,
        assigned_to_user_id: form.assigned_to_user_id
          ? Number(form.assigned_to_user_id)
          : undefined,
        notes: form.notes || undefined,
      })

      setForm(DEFAULT_TASK_FORM)
      await loadDashboardAndTasks()
    } catch (error) {
      setErrorMessage(error?.response?.data?.message || 'Unable to create housekeeping task.')
    } finally {
      setSubmitting(false)
    }
  }

  async function handleAssignTask(taskId, assignedToUserId) {
    setUpdatingTaskId(taskId)
    setErrorMessage('')

    try {
      await assignHousekeepingTask(taskId, {
        assigned_to_user_id: assignedToUserId ? Number(assignedToUserId) : null,
      })
      await loadDashboardAndTasks()
    } catch (error) {
      setErrorMessage(error?.response?.data?.message || 'Unable to assign housekeeping task.')
    } finally {
      setUpdatingTaskId(null)
    }
  }

  async function handleUpdateTaskStatus(taskId, status) {
    setUpdatingTaskId(taskId)
    setErrorMessage('')

    try {
      await updateHousekeepingTaskStatus(taskId, { status })
      await loadDashboardAndTasks()
    } catch (error) {
      setErrorMessage(error?.response?.data?.message || 'Unable to update task status.')
    } finally {
      setUpdatingTaskId(null)
    }
  }

  return (
    <main className="w-full space-y-5 p-4 md:p-6">
      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="flex justify-end">
          <Link
            to="/maintenance"
            className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            Maintenance
          </Link>
        </div>
      </section>

      {errorMessage ? (
        <section className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {errorMessage}
        </section>
      ) : null}

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <article className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Pending</p>
          <p className="mt-2 text-2xl font-bold text-amber-700">{summary.pending || 0}</p>
        </article>
        <article className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">In Progress</p>
          <p className="mt-2 text-2xl font-bold text-sky-700">{summary.inProgress || 0}</p>
        </article>
        <article className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Completed</p>
          <p className="mt-2 text-2xl font-bold text-black">{summary.completed || 0}</p>
        </article>
        <article className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Cancelled</p>
          <p className="mt-2 text-2xl font-bold text-rose-700">{summary.cancelled || 0}</p>
        </article>
        <article className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Rooms Cleaning</p>
          <p className="mt-2 text-2xl font-bold text-black">{summary.roomsInCleaning || 0}</p>
        </article>
      </section>

      <section className="grid grid-cols-1 gap-5 xl:grid-cols-3">
        <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm xl:col-span-1">
          <div className="mb-4 flex items-center gap-2">
            <Sparkles size={18} className="text-black" />
            <h2 className="text-lg font-semibold text-slate-900">Create Task</h2>
          </div>
          <form className="space-y-3" onSubmit={handleCreateTask}>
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
              <span className="font-semibold text-slate-700">Booking ID (optional)</span>
              <input
                type="number"
                min={1}
                value={form.booking_id}
                onChange={(event) => handleFormChange('booking_id', event.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2"
                placeholder="Link to booking"
              />
            </label>

            <label className="block space-y-1 text-sm">
              <span className="font-semibold text-slate-700">Task Type</span>
              <select
                value={form.task_type}
                onChange={(event) => handleFormChange('task_type', event.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2"
              >
                {HOUSEKEEPING_TASK_TYPES.map((taskType) => (
                  <option key={taskType} value={taskType}>
                    {getHousekeepingTaskTypeLabel(taskType)}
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
                {HOUSEKEEPING_PRIORITIES.map((priority) => (
                  <option key={priority} value={priority}>
                    {getHousekeepingPriorityLabel(priority)}
                  </option>
                ))}
              </select>
            </label>

            <label className="block space-y-1 text-sm">
              <span className="font-semibold text-slate-700">Initial Status</span>
              <select
                value={form.status}
                onChange={(event) => handleFormChange('status', event.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2"
              >
                {HOUSEKEEPING_STATUSES.map((status) => (
                  <option key={status} value={status}>
                    {getHousekeepingStatusLabel(status)}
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
              <span className="font-semibold text-slate-700">Scheduled For (optional)</span>
              <input
                type="datetime-local"
                value={form.scheduled_for}
                onChange={(event) => handleFormChange('scheduled_for', event.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2"
              />
            </label>

            <label className="block space-y-1 text-sm">
              <span className="font-semibold text-slate-700">Notes</span>
              <textarea
                value={form.notes}
                onChange={(event) => handleFormChange('notes', event.target.value)}
                className="h-20 w-full rounded-lg border border-slate-300 px-3 py-2"
              />
            </label>

            <button
              type="submit"
              disabled={submitting}
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-black px-4 py-2 text-sm font-semibold text-white hover:bg-slate-900 disabled:opacity-60"
            >
              {submitting ? <LoaderCircle size={16} className="animate-spin" /> : <BedDouble size={16} />}
              {submitting ? 'Creating...' : 'Create Task'}
            </button>
          </form>
        </article>

        <article className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm xl:col-span-2">
          <div className="border-b border-slate-200 px-5 py-4">
            <h2 className="text-lg font-semibold text-slate-900">Task List</h2>
            <p className="text-sm text-slate-500">Assign staff and update housekeeping status.</p>
          </div>

          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left">
              <thead>
                <tr className="text-xs uppercase text-slate-500">
                  <th className="px-4 py-3">Task</th>
                  <th className="px-4 py-3">Room</th>
                  <th className="px-4 py-3">Priority</th>
                  <th className="px-4 py-3">Assigned</th>
                  <th className="px-4 py-3">Schedule</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {loading ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-10 text-center text-slate-500">
                      Loading housekeeping tasks...
                    </td>
                  </tr>
                ) : tasks.length ? (
                  tasks.map((task) => (
                    <tr key={task.id} className="hover:bg-slate-50">
                      <td className="px-4 py-3">
                        <p className="font-semibold text-slate-900">#{task.id}</p>
                        <p className="text-xs text-slate-500">{getHousekeepingTaskTypeLabel(task.taskType)}</p>
                      </td>
                      <td className="px-4 py-3 text-slate-700">{task.roomNumber || '-'}</td>
                      <td className="px-4 py-3 text-slate-700">
                        {getHousekeepingPriorityLabel(task.priority)}
                      </td>
                      <td className="px-4 py-3">
                        <select
                          value={task.assignedToUserId || ''}
                          disabled={updatingTaskId === task.id}
                          onChange={(event) => handleAssignTask(task.id, event.target.value)}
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
                      <td className="px-4 py-3 text-slate-600">{formatDateTime(task.scheduledFor)}</td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${getHousekeepingStatusBadgeClass(
                            task.status,
                          )}`}
                        >
                          {getHousekeepingStatusLabel(task.status)}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap gap-1">
                          {task.status === 'pending' ? (
                            <button
                              type="button"
                              disabled={updatingTaskId === task.id}
                              onClick={() => handleUpdateTaskStatus(task.id, 'in_progress')}
                              className="rounded border border-sky-200 px-2 py-1 text-xs font-semibold text-sky-700 hover:bg-sky-50 disabled:opacity-60"
                            >
                              Start
                            </button>
                          ) : null}
                          {task.status === 'in_progress' ? (
                            <button
                              type="button"
                              disabled={updatingTaskId === task.id}
                              onClick={() => handleUpdateTaskStatus(task.id, 'completed')}
                              className="rounded border border-slate-300 px-2 py-1 text-xs font-semibold text-black hover:bg-slate-50 disabled:opacity-60"
                            >
                              Complete
                            </button>
                          ) : null}
                          {['pending', 'in_progress'].includes(task.status) ? (
                            <button
                              type="button"
                              disabled={updatingTaskId === task.id}
                              onClick={() => handleUpdateTaskStatus(task.id, 'cancelled')}
                              className="rounded border border-rose-200 px-2 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-50 disabled:opacity-60"
                            >
                              Cancel
                            </button>
                          ) : null}
                        </div>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={7} className="px-4 py-10 text-center text-slate-500">
                      No housekeeping tasks found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </article>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex items-center gap-2">
          <ClipboardCheck size={16} className="text-black" />
          <p className="text-sm text-slate-600">
            Room status auto-updates to <strong>cleaning</strong> for active housekeeping tasks.
          </p>
        </div>
      </section>
    </main>
  )
}

export default HousekeepingDashboardPage
