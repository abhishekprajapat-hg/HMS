export const MAINTENANCE_CATEGORIES = [
  'electrical',
  'plumbing',
  'hvac',
  'furniture',
  'appliance',
  'other',
]

export const MAINTENANCE_PRIORITIES = ['low', 'medium', 'high', 'critical']
export const MAINTENANCE_STATUSES = ['open', 'in_progress', 'resolved', 'closed']

const CATEGORY_LABELS = {
  electrical: 'Electrical',
  plumbing: 'Plumbing',
  hvac: 'HVAC',
  furniture: 'Furniture',
  appliance: 'Appliance',
  other: 'Other',
}

const PRIORITY_LABELS = {
  low: 'Low',
  medium: 'Medium',
  high: 'High',
  critical: 'Critical',
}

const STATUS_LABELS = {
  open: 'Open',
  in_progress: 'In Progress',
  resolved: 'Resolved',
  closed: 'Closed',
}

export function getMaintenanceCategoryLabel(value) {
  return CATEGORY_LABELS[String(value || '').toLowerCase()] || 'Unknown'
}

export function getMaintenancePriorityLabel(value) {
  return PRIORITY_LABELS[String(value || '').toLowerCase()] || 'Unknown'
}

export function getMaintenanceStatusLabel(value) {
  return STATUS_LABELS[String(value || '').toLowerCase()] || 'Unknown'
}

export function getMaintenanceStatusBadgeClass(value) {
  const normalized = String(value || '').toLowerCase()

  if (normalized === 'resolved' || normalized === 'closed') {
    return 'bg-slate-100 text-black'
  }
  if (normalized === 'in_progress') {
    return 'bg-sky-100 text-sky-700'
  }

  return 'bg-amber-100 text-amber-700'
}
