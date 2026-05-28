const { normalizeRole } = require('../utils/roleUtils')

function roleMiddleware(allowedRoles = []) {
  const normalizedAllowedRoles = allowedRoles.map((role) => normalizeRole(role))

  return function roleCheck(req, res, next) {
    const currentRole = normalizeRole(req.auth?.role)
    if (!currentRole || !normalizedAllowedRoles.includes(currentRole)) {
      return res.status(403).json({
        status: 'error',
        message: 'Forbidden. You do not have access to this resource.',
      })
    }
    return next()
  }
}

module.exports = roleMiddleware
