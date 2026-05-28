const { MaintenanceRequest, Room, User, getNextSequence } = require('../models')
const { createHttpError } = require('../utils/httpError')
const { getHousekeepingStaffOptions } = require('./housekeepingService')
const { recalculateRoomOperationalStatus } = require('./roomStatusService')

const MAINTENANCE_CATEGORIES = ['electrical', 'plumbing', 'hvac', 'furniture', 'appliance', 'other']
const MAINTENANCE_PRIORITIES = ['low', 'medium', 'high', 'critical']
const MAINTENANCE_STATUSES = ['open', 'in_progress', 'resolved', 'closed']

function toNumber(value, defaultValue = 0) {
  const parsed = Number(value)
  if (Number.isNaN(parsed)) {
    return defaultValue
  }
  return parsed
}

function sanitizePagination({ page = 1, limit = 10 }) {
  const safePage = Math.max(1, toNumber(page, 1))
  const safeLimit = Math.min(100, Math.max(1, toNumber(limit, 10)))
  return {
    page: safePage,
    limit: safeLimit,
    offset: (safePage - 1) * safeLimit,
  }
}

function normalizeEnum(value, allowedValues) {
  const normalized = String(value || '')
    .trim()
    .toLowerCase()

  if (!allowedValues.includes(normalized)) {
    return null
  }
  return normalized
}

function formatDateOnly(value) {
  if (!value) {
    return null
  }
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) {
    return null
  }
  return date.toISOString()
}

async function ensureRoomExists(roomId) {
  const room = await Room.findOne({ id: toNumber(roomId) }).select('id roomNumber').lean()
  if (!room) {
    throw createHttpError(404, 'Room not found.')
  }
  return room
}

async function ensureAssignableUser(userId) {
  const user = await User.findOne({ id: toNumber(userId) }).select('id fullName status').lean()
  if (!user) {
    throw createHttpError(404, 'Assigned user not found.')
  }
  if (user.status !== 'active') {
    throw createHttpError(400, 'Assigned user is not active.')
  }
  return user
}

function mapRequestRow(request, { roomMap, userMap }) {
  const room = roomMap.get(request.roomId)
  const assignedUser = request.assignedToUserId ? userMap.get(request.assignedToUserId) : null
  const reportedByUser = request.reportedByUserId ? userMap.get(request.reportedByUserId) : null

  return {
    id: request.id,
    roomId: request.roomId,
    roomNumber: room?.roomNumber || null,
    issueCategory: request.issueCategory,
    description: request.description,
    priority: request.priority,
    status: request.status,
    reportedAt: formatDateOnly(request.reportedAt),
    resolvedAt: formatDateOnly(request.resolvedAt),
    assignedToUserId: request.assignedToUserId,
    assignedToName: assignedUser?.fullName || null,
    reportedByUserId: request.reportedByUserId,
    reportedByName: reportedByUser?.fullName || null,
    createdAt: request.createdAt,
    updatedAt: request.updatedAt,
  }
}

async function buildRequestMaps(requests) {
  const roomIds = [...new Set(requests.map((request) => request.roomId))]
  const userIds = [
    ...new Set(
      requests
        .flatMap((request) => [request.assignedToUserId, request.reportedByUserId])
        .filter((userId) => userId !== null),
    ),
  ]

  const [rooms, users] = await Promise.all([
    roomIds.length ? Room.find({ id: { $in: roomIds } }).select('id roomNumber').lean() : [],
    userIds.length ? User.find({ id: { $in: userIds } }).select('id fullName').lean() : [],
  ])

  const roomMap = rooms.reduce((map, room) => {
    map.set(room.id, room)
    return map
  }, new Map())
  const userMap = users.reduce((map, user) => {
    map.set(user.id, user)
    return map
  }, new Map())

  return { roomMap, userMap }
}

async function getRequestByIdRaw(requestId) {
  return MaintenanceRequest.findOne({ id: toNumber(requestId) }).lean()
}

async function ensureRequestExists(requestId) {
  const request = await getRequestByIdRaw(requestId)
  if (!request) {
    throw createHttpError(404, 'Maintenance request not found.')
  }
  return request
}

async function getRequestById(requestId) {
  const request = await ensureRequestExists(requestId)
  const maps = await buildRequestMaps([request])
  return mapRequestRow(request, maps)
}

async function getMaintenanceRequests(filters = {}) {
  const pagination = sanitizePagination({
    page: filters.page,
    limit: filters.limit,
  })

  const query = {}
  if (filters.roomId) {
    query.roomId = toNumber(filters.roomId)
  }
  if (filters.assignedToUserId) {
    query.assignedToUserId = toNumber(filters.assignedToUserId)
  }
  if (filters.status) {
    const normalizedStatus = normalizeEnum(filters.status, MAINTENANCE_STATUSES)
    if (normalizedStatus) {
      query.status = normalizedStatus
    }
  }
  if (filters.priority) {
    const normalizedPriority = normalizeEnum(filters.priority, MAINTENANCE_PRIORITIES)
    if (normalizedPriority) {
      query.priority = normalizedPriority
    }
  }

  const [total, rows] = await Promise.all([
    MaintenanceRequest.countDocuments(query),
    MaintenanceRequest.find(query)
      .sort({ createdAt: -1 })
      .skip(pagination.offset)
      .limit(pagination.limit)
      .lean(),
  ])

  const maps = await buildRequestMaps(rows)

  return {
    requests: rows.map((row) => mapRequestRow(row, maps)),
    pagination: {
      page: pagination.page,
      limit: pagination.limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / pagination.limit)),
    },
  }
}

async function createMaintenanceRequest(payload, reportedByUserId) {
  const room = await ensureRoomExists(payload.roomId)

  let normalizedAssignedToUserId = null
  if (
    payload.assignedToUserId !== null &&
    payload.assignedToUserId !== undefined &&
    payload.assignedToUserId !== ''
  ) {
    const assignedUser = await ensureAssignableUser(payload.assignedToUserId)
    normalizedAssignedToUserId = assignedUser.id
  }

  const issueCategory = normalizeEnum(payload.issueCategory || 'other', MAINTENANCE_CATEGORIES)
  if (!issueCategory) {
    throw createHttpError(
      400,
      `Invalid issue category. Allowed: ${MAINTENANCE_CATEGORIES.join(', ')}`,
    )
  }

  const priority = normalizeEnum(payload.priority || 'medium', MAINTENANCE_PRIORITIES)
  if (!priority) {
    throw createHttpError(400, `Invalid priority. Allowed: ${MAINTENANCE_PRIORITIES.join(', ')}`)
  }

  const status = normalizeEnum(payload.status || 'open', MAINTENANCE_STATUSES)
  if (!status) {
    throw createHttpError(400, `Invalid status. Allowed: ${MAINTENANCE_STATUSES.join(', ')}`)
  }

  const requestId = await getNextSequence('maintenance_requests')
  await MaintenanceRequest.create({
    id: requestId,
    roomId: room.id,
    reportedByUserId: reportedByUserId || null,
    issueCategory,
    description: String(payload.description || '').trim(),
    priority,
    status,
    reportedAt: new Date(),
    resolvedAt: ['resolved', 'closed'].includes(status) ? new Date() : null,
    assignedToUserId: normalizedAssignedToUserId,
  })

  await recalculateRoomOperationalStatus(room.id)
  return getRequestById(requestId)
}

async function updateMaintenanceStatus(requestId, payload) {
  const request = await ensureRequestExists(requestId)

  const updates = {}

  if (Object.prototype.hasOwnProperty.call(payload, 'status')) {
    const normalizedStatus = normalizeEnum(payload.status, MAINTENANCE_STATUSES)
    if (!normalizedStatus) {
      throw createHttpError(400, `Invalid status. Allowed: ${MAINTENANCE_STATUSES.join(', ')}`)
    }

    updates.status = normalizedStatus
    updates.resolvedAt = ['resolved', 'closed'].includes(normalizedStatus) ? new Date() : null
  }

  if (Object.prototype.hasOwnProperty.call(payload, 'assignedToUserId')) {
    if (
      payload.assignedToUserId === null ||
      payload.assignedToUserId === undefined ||
      payload.assignedToUserId === ''
    ) {
      updates.assignedToUserId = null
    } else {
      const assignedUser = await ensureAssignableUser(payload.assignedToUserId)
      updates.assignedToUserId = assignedUser.id
    }
  }

  if (!Object.keys(updates).length) {
    return getRequestById(request.id)
  }

  await MaintenanceRequest.updateOne(
    { id: request.id },
    {
      $set: updates,
    },
  )

  await recalculateRoomOperationalStatus(request.roomId)
  return getRequestById(request.id)
}

module.exports = {
  MAINTENANCE_CATEGORIES,
  MAINTENANCE_PRIORITIES,
  MAINTENANCE_STATUSES,
  getMaintenanceRequests,
  createMaintenanceRequest,
  updateMaintenanceStatus,
  getMaintenanceStaffOptions: getHousekeepingStaffOptions,
}
