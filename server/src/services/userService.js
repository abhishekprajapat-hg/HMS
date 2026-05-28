const { Role, User } = require('../models')
const { normalizeRole } = require('../utils/roleUtils')

async function getUserById(userId) {
  const normalizedUserId = Number(userId)
  const user = await User.findOne({ id: normalizedUserId }).lean()
  if (!user) {
    return null
  }

  const role = await Role.findOne({ id: user.roleId }).select('name').lean()

  return {
    id: user.id,
    fullName: user.fullName,
    email: user.email,
    phone: user.phone,
    status: user.status,
    role: normalizeRole(role?.name || 'customer'),
    lastLoginAt: user.lastLoginAt,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  }
}

module.exports = {
  getUserById,
}
