import http from './http'

export async function fetchMaintenanceRequests(params = {}) {
  const { data } = await http.get('/api/maintenance', { params })
  return data
}

export async function fetchMaintenanceStaffOptions() {
  const { data } = await http.get('/api/maintenance/staff-options')
  return data
}

export async function createMaintenanceRequest(payload) {
  const { data } = await http.post('/api/maintenance', payload)
  return data
}

export async function updateMaintenanceRequestStatus(requestId, payload) {
  const { data } = await http.patch(`/api/maintenance/${requestId}/status`, payload)
  return data
}
