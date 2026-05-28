const {
  Booking,
  HousekeepingTask,
  Role,
  Room,
  User,
  getNextSequence,
} = require('../models')
const { createHttpError } = require('../utils/httpError')
const { recalculateRoomOperationalStatus } = require('./roomStatusService')

const HOUSEKEEPING_TASK_TYPES = ['cleaning', 'laundry', 'turndown', 'inspection', 'deep_cleaning']
const HOUSEKEEPING_PRIORITIES = ['low', 'medium', 'high', 'urgent']
const HOUSEKEEPING_STATUSES = ['pending', 'in_progress', 'completed', 'cancelled']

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

function parseDate(value, label) {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) {
    throw createHttpError(400, `Invalid ${label}.`)
  }
  return date
}

async function ensureRoomExists(roomId) {
  const room = await Room.findOne({ id: toNumber(roomId) }).select('id roomNumber').lean()
  if (!room) {
    throw createHttpError(404, 'Room not found.')
  }
  return room
}

async function ensureBookingExists(bookingId) {
  const booking = await Booking.findOne({ id: toNumber(bookingId) }).select('id roomId bookingCode').lean()
  if (!booking) {
    throw createHttpError(404, 'Booking not found.')
  }
  return booking
}

async function ensureAssignableUser(userId) {
  const user = await User.findOne({ id: toNumber(userId) }).select('id fullName status roleId').lean()
  if (!user) {
    throw createHttpError(404, 'Assigned user not found.')
  }
  if (user.status !== 'active') {
    throw createHttpError(400, 'Assigned user is not active.')
  }
  return user
}

function mapTaskRow(task, { roomMap, bookingMap, userMap }) {
  const room = roomMap.get(task.roomId)
  const booking = task.bookingId ? bookingMap.get(task.bookingId) : null
  const assignedUser = task.assignedToUserId ? userMap.get(task.assignedToUserId) : null

  return {
    id: task.id,
    roomId: task.roomId,
    roomNumber: room?.roomNumber || null,
    bookingId: task.bookingId,
    bookingCode: booking?.bookingCode || null,
    taskType: task.taskType,
    priority: task.priority,
    status: task.status,
    scheduledFor: formatDateOnly(task.scheduledFor),
    completedAt: formatDateOnly(task.completedAt),
    assignedToUserId: task.assignedToUserId,
    assignedToName: assignedUser?.fullName || null,
    notes: task.notes,
    createdByUserId: task.createdByUserId,
    createdAt: task.createdAt,
    updatedAt: task.updatedAt,
  }
}

async function buildTaskMaps(tasks) {
  const roomIds = [...new Set(tasks.map((task) => task.roomId))]
  const bookingIds = [
    ...new Set(tasks.map((task) => task.bookingId).filter((bookingId) => bookingId !== null)),
  ]
  const assignedUserIds = [
    ...new Set(
      tasks
        .map((task) => task.assignedToUserId)
        .filter((assignedToUserId) => assignedToUserId !== null),
    ),
  ]

  const [rooms, bookings, users] = await Promise.all([
    roomIds.length ? Room.find({ id: { $in: roomIds } }).select('id roomNumber').lean() : [],
    bookingIds.length
      ? Booking.find({ id: { $in: bookingIds } }).select('id bookingCode').lean()
      : [],
    assignedUserIds.length
      ? User.find({ id: { $in: assignedUserIds } }).select('id fullName').lean()
      : [],
  ])

  const roomMap = rooms.reduce((map, room) => {
    map.set(room.id, room)
    return map
  }, new Map())
  const bookingMap = bookings.reduce((map, booking) => {
    map.set(booking.id, booking)
    return map
  }, new Map())
  const userMap = users.reduce((map, user) => {
    map.set(user.id, user)
    return map
  }, new Map())

  return { roomMap, bookingMap, userMap }
}

async function getTaskByIdRaw(taskId) {
  return HousekeepingTask.findOne({ id: toNumber(taskId) }).lean()
}

async function ensureTaskExists(taskId) {
  const task = await getTaskByIdRaw(taskId)
  if (!task) {
    throw createHttpError(404, 'Housekeeping task not found.')
  }
  return task
}

async function getTaskById(taskId) {
  const task = await ensureTaskExists(taskId)
  const maps = await buildTaskMaps([task])
  return mapTaskRow(task, maps)
}

async function getHousekeepingStaffOptions() {
  const allowedRoleNames = ['housekeeping', 'manager', 'receptionist', 'admin']
  const roles = await Role.find({ name: { $in: allowedRoleNames } }).select('id name').lean()
  const roleIds = roles.map((role) => role.id)
  const roleNameById = roles.reduce((accumulator, role) => {
    accumulator.set(role.id, role.name)
    return accumulator
  }, new Map())

  if (!roleIds.length) {
    return []
  }

  const users = await User.find({
    roleId: { $in: roleIds },
    status: 'active',
  })
    .select('id fullName roleId')
    .sort({ fullName: 1 })
    .lean()

  return users.map((user) => ({
    id: user.id,
    fullName: user.fullName,
    role: roleNameById.get(user.roleId) || null,
  }))
}

async function getHousekeepingTasks(filters = {}) {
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
    const normalizedStatus = normalizeEnum(filters.status, HOUSEKEEPING_STATUSES)
    if (normalizedStatus) {
      query.status = normalizedStatus
    }
  }
  if (filters.taskType) {
    const normalizedTaskType = normalizeEnum(filters.taskType, HOUSEKEEPING_TASK_TYPES)
    if (normalizedTaskType) {
      query.taskType = normalizedTaskType
    }
  }

  const [total, rows] = await Promise.all([
    HousekeepingTask.countDocuments(query),
    HousekeepingTask.find(query)
      .sort({ createdAt: -1 })
      .skip(pagination.offset)
      .limit(pagination.limit)
      .lean(),
  ])

  const maps = await buildTaskMaps(rows)

  return {
    tasks: rows.map((row) => mapTaskRow(row, maps)),
    pagination: {
      page: pagination.page,
      limit: pagination.limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / pagination.limit)),
    },
  }
}

async function getHousekeepingDashboard() {
  const [statusRows, roomCleaningCount, recentTasks] = await Promise.all([
    HousekeepingTask.aggregate([
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 },
        },
      },
    ]),
    Room.countDocuments({ status: 'cleaning' }),
    HousekeepingTask.find({})
      .sort({ createdAt: -1 })
      .limit(8)
      .lean(),
  ])

  const statusCounts = statusRows.reduce((accumulator, row) => {
    accumulator[row._id] = toNumber(row.count)
    return accumulator
  }, {})

  const maps = await buildTaskMaps(recentTasks)

  return {
    summary: {
      pending: statusCounts.pending || 0,
      inProgress: statusCounts.in_progress || 0,
      completed: statusCounts.completed || 0,
      cancelled: statusCounts.cancelled || 0,
      roomsInCleaning: toNumber(roomCleaningCount),
    },
    recentTasks: recentTasks.map((task) => mapTaskRow(task, maps)),
  }
}

async function createHousekeepingTask(payload, createdByUserId) {
  const room = await ensureRoomExists(payload.roomId)

  let normalizedBookingId = null
  if (payload.bookingId !== null && payload.bookingId !== undefined && payload.bookingId !== '') {
    const booking = await ensureBookingExists(payload.bookingId)
    if (booking.roomId !== room.id) {
      throw createHttpError(400, 'Selected booking does not belong to the selected room.')
    }
    normalizedBookingId = booking.id
  }

  let normalizedAssignedToUserId = null
  if (
    payload.assignedToUserId !== null &&
    payload.assignedToUserId !== undefined &&
    payload.assignedToUserId !== ''
  ) {
    const assignedUser = await ensureAssignableUser(payload.assignedToUserId)
    normalizedAssignedToUserId = assignedUser.id
  }

  const taskType = normalizeEnum(payload.taskType, HOUSEKEEPING_TASK_TYPES)
  if (!taskType) {
    throw createHttpError(400, `Invalid task type. Allowed: ${HOUSEKEEPING_TASK_TYPES.join(', ')}`)
  }

  const priority = normalizeEnum(payload.priority || 'medium', HOUSEKEEPING_PRIORITIES)
  if (!priority) {
    throw createHttpError(400, `Invalid priority. Allowed: ${HOUSEKEEPING_PRIORITIES.join(', ')}`)
  }

  const status = normalizeEnum(payload.status || 'pending', HOUSEKEEPING_STATUSES)
  if (!status) {
    throw createHttpError(400, `Invalid status. Allowed: ${HOUSEKEEPING_STATUSES.join(', ')}`)
  }

  const taskId = await getNextSequence('housekeeping_tasks')
  await HousekeepingTask.create({
    id: taskId,
    roomId: room.id,
    bookingId: normalizedBookingId,
    taskType,
    priority,
    status,
    scheduledFor: payload.scheduledFor ? parseDate(payload.scheduledFor, 'scheduled time') : null,
    completedAt: status === 'completed' ? new Date() : null,
    assignedToUserId: normalizedAssignedToUserId,
    notes: payload.notes || null,
    createdByUserId: createdByUserId || null,
  })

  await recalculateRoomOperationalStatus(room.id)
  return getTaskById(taskId)
}

async function assignHousekeepingTask(taskId, assignedToUserId) {
  const task = await ensureTaskExists(taskId)

  let normalizedAssignedToUserId = null
  if (assignedToUserId !== null && assignedToUserId !== undefined && assignedToUserId !== '') {
    const assignedUser = await ensureAssignableUser(assignedToUserId)
    normalizedAssignedToUserId = assignedUser.id
  }

  await HousekeepingTask.updateOne(
    { id: task.id },
    {
      $set: {
        assignedToUserId: normalizedAssignedToUserId,
      },
    },
  )

  return getTaskById(task.id)
}

async function updateHousekeepingTaskStatus(taskId, status) {
  const task = await ensureTaskExists(taskId)

  const normalizedStatus = normalizeEnum(status, HOUSEKEEPING_STATUSES)
  if (!normalizedStatus) {
    throw createHttpError(400, `Invalid status. Allowed: ${HOUSEKEEPING_STATUSES.join(', ')}`)
  }

  await HousekeepingTask.updateOne(
    { id: task.id },
    {
      $set: {
        status: normalizedStatus,
        completedAt: normalizedStatus === 'completed' ? new Date() : null,
      },
    },
  )

  await recalculateRoomOperationalStatus(task.roomId)
  return getTaskById(task.id)
}

module.exports = {
  HOUSEKEEPING_TASK_TYPES,
  HOUSEKEEPING_PRIORITIES,
  HOUSEKEEPING_STATUSES,
  getHousekeepingDashboard,
  getHousekeepingTasks,
  getHousekeepingStaffOptions,
  createHousekeepingTask,
  assignHousekeepingTask,
  updateHousekeepingTaskStatus,
}
