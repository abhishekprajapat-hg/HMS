const ROLE_ALIASES = {
  front_desk: 'receptionist',
}

const ALLOWED_ROLES = [
  'admin',
  'manager',
  'receptionist',
  'housekeeping',
  'customer',
]

function normalizeRole(role) {
  const normalizedRole = String(role || '')
    .trim()
    .toLowerCase()
  return ROLE_ALIASES[normalizedRole] || normalizedRole
}

function isAllowedRole(role) {
  return ALLOWED_ROLES.includes(normalizeRole(role))
}

module.exports = {
  ALLOWED_ROLES,
  normalizeRole,
  isAllowedRole,
}
