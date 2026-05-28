export const HOUSEKEEPING_TASK_TYPES = [
  'cleaning',
  'laundry',
  'turndown',
  'inspection',
  'deep_cleaning',
]

export const HOUSEKEEPING_PRIORITIES = ['low', 'medium', 'high', 'urgent']
export const HOUSEKEEPING_STATUSES = ['pending', 'in_progress', 'completed', 'cancelled']

const TASK_TYPE_LABELS = {
  cleaning: 'Cleaning',
  laundry: 'Laundry',
  turndown: 'Turndown',
  inspection: 'Inspection',
  deep_cleaning: 'Deep Cleaning',
}

const PRIORITY_LABELS = {
  low: 'Low',
  medium: 'Medium',
  high: 'High',
  urgent: 'Urgent',
}

const STATUS_LABELS = {
  pending: 'Pending',
  in_progress: 'In Progress',
  completed: 'Completed',
  cancelled: 'Cancelled',
}

export function getHousekeepingTaskTypeLabel(value) {
  return TASK_TYPE_LABELS[String(value || '').toLowerCase()] || 'Unknown'
}

export function getHousekeepingPriorityLabel(value) {
  return PRIORITY_LABELS[String(value || '').toLowerCase()] || 'Unknown'
}

export function getHousekeepingStatusLabel(value) {
  return STATUS_LABELS[String(value || '').toLowerCase()] || 'Unknown'
}

export function getHousekeepingStatusBadgeClass(value) {
  const normalized = String(value || '').toLowerCase()

  if (normalized === 'completed') {
    return 'bg-slate-100 text-black'
  }
  if (normalized === 'in_progress') {
    return 'bg-sky-100 text-sky-700'
  }
  if (normalized === 'cancelled') {
    return 'bg-rose-100 text-rose-700'
  }

  return 'bg-amber-100 text-amber-700'
}
