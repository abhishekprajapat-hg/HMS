export const ROLES = {
  ADMIN: 'admin',
  MANAGER: 'manager',
  RECEPTIONIST: 'receptionist',
  HOUSEKEEPING: 'housekeeping',
  CUSTOMER: 'customer',
}

export const DASHBOARD_PATHS = {
  [ROLES.ADMIN]: '/dashboard/admin',
  [ROLES.MANAGER]: '/dashboard/manager',
  [ROLES.RECEPTIONIST]: '/dashboard/receptionist',
  [ROLES.HOUSEKEEPING]: '/dashboard/housekeeping',
  [ROLES.CUSTOMER]: '/dashboard/customer',
}
