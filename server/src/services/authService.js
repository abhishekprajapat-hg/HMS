const bcrypt = require('bcryptjs')
const { Role, User, getNextSequence } = require('../models')
const { createHttpError } = require('../utils/httpError')
const { ALLOWED_ROLES, isAllowedRole, normalizeRole } = require('../utils/roleUtils')
const { signAccessToken } = require('./tokenService')

const ROLE_DESCRIPTIONS = {
  admin: 'System administrator with full access',
  manager: 'Hotel operations manager',
  receptionist: 'Front desk and reservation operations',
  housekeeping: 'Housekeeping staff',
  customer: 'Hotel customer',
}

async function ensureDefaultRoles() {
  for (const roleName of ALLOWED_ROLES) {
    const existingRole = await Role.findOne({ name: roleName })
    if (!existingRole) {
      await Role.create({
        id: await getNextSequence('roles'),
        name: roleName,
        description: ROLE_DESCRIPTIONS[roleName] || null,
      })
      continue
    }

    const nextDescription = ROLE_DESCRIPTIONS[roleName] || null
    if (existingRole.description !== nextDescription) {
      existingRole.description = nextDescription
      await existingRole.save()
    }
  }
}

async function findRoleByName(roleName) {
  const role = await Role.findOne({ name: normalizeRole(roleName) }).lean()
  if (!role) {
    return null
  }
  return {
    id: role.id,
    name: role.name,
  }
}

async function createUser({
  fullName,
  email,
  phone,
  password,
  role = 'customer',
}) {
  const normalizedRole = normalizeRole(role || 'customer')

  if (!isAllowedRole(normalizedRole)) {
    throw createHttpError(400, 'Invalid role selected.')
  }

  const normalizedEmail = String(email || '').trim().toLowerCase()
  const normalizedPhone = phone ? String(phone).trim() : null

  const existingByEmail = await User.findOne({ email: normalizedEmail }).select('id').lean()
  if (existingByEmail) {
    throw createHttpError(409, 'Email already exists.')
  }

  if (normalizedPhone) {
    const existingByPhone = await User.findOne({ phone: normalizedPhone }).select('id').lean()
    if (existingByPhone) {
      throw createHttpError(409, 'Phone number already exists.')
    }
  }

  let roleRecord = await findRoleByName(normalizedRole)
  if (!roleRecord) {
    await Role.create({
      id: await getNextSequence('roles'),
      name: normalizedRole,
      description: ROLE_DESCRIPTIONS[normalizedRole] || null,
    })
    roleRecord = await findRoleByName(normalizedRole)
  }

  const passwordHash = await bcrypt.hash(password, 10)
  const nextUserId = await getNextSequence('users')

  try {
    await User.create({
      id: nextUserId,
      roleId: roleRecord.id,
      fullName: String(fullName).trim(),
      email: normalizedEmail,
      phone: normalizedPhone,
      passwordHash,
      status: 'active',
    })
  } catch (error) {
    if (error?.code === 11000) {
      if (error?.keyPattern?.email) {
        throw createHttpError(409, 'Email already exists.')
      }
      if (error?.keyPattern?.phone) {
        throw createHttpError(409, 'Phone number already exists.')
      }
    }
    throw createHttpError(500, 'Unable to register user.')
  }

  return {
    id: nextUserId,
    fullName: String(fullName).trim(),
    email: normalizedEmail,
    phone: normalizedPhone,
    role: normalizedRole,
    status: 'active',
  }
}

async function loginUser({ email, password }) {
  const normalizedEmail = String(email || '').trim().toLowerCase()
  const user = await User.findOne({ email: normalizedEmail }).lean()

  if (!user) {
    throw createHttpError(401, 'Invalid email or password.')
  }

  const isPasswordValid = await bcrypt.compare(password, user.passwordHash)
  if (!isPasswordValid) {
    throw createHttpError(401, 'Invalid email or password.')
  }

  if (user.status !== 'active') {
    throw createHttpError(403, 'Your account is not active.')
  }

  const roleRecord = await Role.findOne({ id: user.roleId }).select('name').lean()
  const normalizedRole = normalizeRole(roleRecord?.name || 'customer')

  const token = signAccessToken({
    userId: user.id,
    email: user.email,
    role: normalizedRole,
  })

  await User.updateOne(
    { id: user.id },
    {
      $set: {
        lastLoginAt: new Date(),
      },
    },
  )

  return {
    token,
    user: {
      id: user.id,
      fullName: user.fullName,
      email: user.email,
      phone: user.phone,
      status: user.status,
      role: normalizedRole,
    },
  }
}

module.exports = {
  ensureDefaultRoles,
  createUser,
  loginUser,
}
