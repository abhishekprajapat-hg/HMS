export const ROOM_STATUSES = ['available', 'booked', 'occupied', 'cleaning', 'maintenance']

export const ROOM_STATUS_LABELS = {
  available: 'Available',
  booked: 'Booked',
  occupied: 'Occupied',
  cleaning: 'Cleaning',
  maintenance: 'Maintenance',
}

export function getRoomStatusLabel(status) {
  return ROOM_STATUS_LABELS[String(status || '').toLowerCase()] || 'Unknown'
}

export function getRoomStatusBadgeClass(status) {
  const normalizedStatus = String(status || '').toLowerCase()

  if (normalizedStatus === 'available') {
    return 'bg-slate-100 text-black'
  }
  if (normalizedStatus === 'booked') {
    return 'bg-amber-100 text-amber-700'
  }
  if (normalizedStatus === 'occupied') {
    return 'bg-sky-100 text-sky-700'
  }
  if (normalizedStatus === 'cleaning') {
    return 'bg-violet-100 text-violet-700'
  }
  if (normalizedStatus === 'maintenance') {
    return 'bg-rose-100 text-rose-700'
  }

  return 'bg-slate-100 text-slate-700'
}
