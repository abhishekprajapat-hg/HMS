import http from './http'

export async function fetchAdminDashboardOverview() {
  const { data } = await http.get('/api/dashboard/admin')
  return data
}
