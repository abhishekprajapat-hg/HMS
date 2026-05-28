const { Room, RoomType, getNextSequence } = require('../models')
const { createHttpError } = require('../utils/httpError')

function toNumber(value, defaultValue = 0) {
  const parsed = Number(value)
  if (Number.isNaN(parsed)) {
    return defaultValue
  }
  return parsed
}

function sanitizePagination({ page = 1, limit = 20 }) {
  const safePage = Math.max(1, toNumber(page, 1))
  const safeLimit = Math.min(100, Math.max(1, toNumber(limit, 20)))
  return {
    page: safePage,
    limit: safeLimit,
    offset: (safePage - 1) * safeLimit,
  }
}

function mapRoomTypeRow(row) {
  return {
    id: row.id,
    name: row.name,
    description: row.description,
    basePrice: toNumber(row.basePrice),
    maxOccupancy: toNumber(row.maxOccupancy),
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  }
}

function mapDbErrorToHttpError(error, fallbackMessage) {
  if (error?.code === 11000) {
    return createHttpError(409, 'Room type name already exists.')
  }
  return createHttpError(500, fallbackMessage)
}

async function getRoomTypeByIdRaw(roomTypeId) {
  const normalizedRoomTypeId = Number(roomTypeId)
  return RoomType.findOne({ id: normalizedRoomTypeId }).lean()
}

async function ensureRoomTypeExists(roomTypeId) {
  const roomType = await getRoomTypeByIdRaw(roomTypeId)
  if (!roomType) {
    throw createHttpError(404, 'Room type not found.')
  }
  return roomType
}

async function getRoomTypes({ search = '', page = 1, limit = 20 } = {}) {
  const pagination = sanitizePagination({ page, limit })
  const normalizedSearch = String(search || '').trim()
  const query = {}

  if (normalizedSearch) {
    const escapedSearch = normalizedSearch.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    query.$or = [
      { name: { $regex: escapedSearch, $options: 'i' } },
      { description: { $regex: escapedSearch, $options: 'i' } },
    ]
  }

  const [total, rows] = await Promise.all([
    RoomType.countDocuments(query),
    RoomType.find(query)
      .sort({ createdAt: -1 })
      .skip(pagination.offset)
      .limit(pagination.limit)
      .lean(),
  ])

  return {
    roomTypes: rows.map(mapRoomTypeRow),
    pagination: {
      page: pagination.page,
      limit: pagination.limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / pagination.limit)),
    },
  }
}

async function getRoomType(roomTypeId) {
  const roomType = await ensureRoomTypeExists(roomTypeId)
  return mapRoomTypeRow(roomType)
}

async function createRoomType(payload) {
  try {
    const roomTypeId = await getNextSequence('room_types')
    await RoomType.create({
      id: roomTypeId,
      name: payload.name,
      description: payload.description || null,
      basePrice: payload.basePrice ?? 0,
      maxOccupancy: payload.maxOccupancy ?? 2,
    })

    const roomType = await getRoomTypeByIdRaw(roomTypeId)
    return mapRoomTypeRow(roomType)
  } catch (error) {
    throw mapDbErrorToHttpError(error, 'Unable to create room type.')
  }
}

async function updateRoomType(roomTypeId, payload) {
  await ensureRoomTypeExists(roomTypeId)
  const normalizedRoomTypeId = Number(roomTypeId)
  const updates = {}

  if (Object.prototype.hasOwnProperty.call(payload, 'name')) {
    updates.name = payload.name
  }
  if (Object.prototype.hasOwnProperty.call(payload, 'description')) {
    updates.description = payload.description || null
  }
  if (Object.prototype.hasOwnProperty.call(payload, 'basePrice')) {
    updates.basePrice = payload.basePrice
  }
  if (Object.prototype.hasOwnProperty.call(payload, 'maxOccupancy')) {
    updates.maxOccupancy = payload.maxOccupancy
  }

  if (Object.keys(updates).length) {
    try {
      await RoomType.updateOne(
        { id: normalizedRoomTypeId },
        {
          $set: updates,
        },
      )
    } catch (error) {
      throw mapDbErrorToHttpError(error, 'Unable to update room type.')
    }
  }

  const updatedRoomType = await getRoomTypeByIdRaw(normalizedRoomTypeId)
  return mapRoomTypeRow(updatedRoomType)
}

async function deleteRoomType(roomTypeId) {
  const normalizedRoomTypeId = Number(roomTypeId)
  await ensureRoomTypeExists(normalizedRoomTypeId)

  const linkedRoom = await Room.findOne({ roomTypeId: normalizedRoomTypeId }).select('id').lean()
  if (linkedRoom) {
    throw createHttpError(
      409,
      'Cannot delete this room type because one or more rooms are linked to it.',
    )
  }

  await RoomType.deleteOne({ id: normalizedRoomTypeId })
}

module.exports = {
  getRoomTypes,
  getRoomType,
  createRoomType,
  updateRoomType,
  deleteRoomType,
  ensureRoomTypeExists,
}
