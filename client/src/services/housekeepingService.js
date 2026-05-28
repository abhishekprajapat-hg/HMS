import http from './http'

export async function fetchHousekeepingDashboard() {
  const { data } = await http.get('/api/housekeeping/dashboard')
  return data
}

export async function fetchHousekeepingTasks(params = {}) {
  const { data } = await http.get('/api/housekeeping/tasks', { params })
  return data
}

export async function fetchHousekeepingStaffOptions() {
  const { data } = await http.get('/api/housekeeping/staff-options')
  return data
}

export async function createHousekeepingTask(payload) {
  const { data } = await http.post('/api/housekeeping/tasks', payload)
  return data
}

export async function assignHousekeepingTask(taskId, payload) {
  const { data } = await http.patch(`/api/housekeeping/tasks/${taskId}/assign`, payload)
  return data
}

export async function updateHousekeepingTaskStatus(taskId, payload) {
  const { data } = await http.patch(`/api/housekeeping/tasks/${taskId}/status`, payload)
  return data
}
