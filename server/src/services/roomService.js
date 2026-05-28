const { Booking, Room, RoomType, getNextSequence } = require('../models')
const { createHttpError } = require('../utils/httpError')
const { ensureRoomTypeExists } = require('./roomTypeService')

const ROOM_STATUSES = ['available', 'booked', 'occupied', 'cleaning', 'maintenance']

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

function normalizeStatus(status) {
  const normalized = String(status || '')
    .trim()
    .toLowerCase()
  if (!ROOM_STATUSES.includes(normalized)) {
    return null
  }
  return normalized
}

function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function mapRoomRow(room, roomType) {
  return {
    id: room.id,
    roomTypeId: room.roomTypeId,
    roomTypeName: roomType?.name || null,
    roomType: roomType
      ? {
          id: roomType.id,
          name: roomType.name,
          description: roomType.description,
          basePrice: toNumber(roomType.basePrice),
          maxOccupancy: toNumber(roomType.maxOccupancy),
        }
      : null,
    roomNumber: room.roomNumber,
    floorNo: room.floorNo,
    capacity: toNumber(room.capacity, 2),
    imageUrl: room.imageUrl || null,
    status: room.status,
    notes: room.notes,
    createdAt: room.createdAt,
    updatedAt: room.updatedAt,
  }
}

function mapDbErrorToHttpError(error, fallbackMessage) {
  if (error?.code === 11000) {
    return createHttpError(409, 'Room number already exists.')
  }
  return createHttpError(500, fallbackMessage)
}

async function getRoomTypesMapByIds(roomTypeIds) {
  if (!roomTypeIds.length) {
    return new Map()
  }

  const roomTypes = await RoomType.find({ id: { $in: roomTypeIds } }).lean()
  return roomTypes.reduce((accumulator, roomType) => {
    accumulator.set(roomType.id, roomType)
    return accumulator
  }, new Map())
}

async function getRoomByIdRaw(roomId) {
  const normalizedRoomId = toNumber(roomId, NaN)
  if (Number.isNaN(normalizedRoomId)) {
    return null
  }

  const room = await Room.findOne({ id: normalizedRoomId }).lean()
  if (!room) {
    return null
  }

  const roomType = await RoomType.findOne({ id: room.roomTypeId }).lean()
  return mapRoomRow(room, roomType)
}

async function ensureRoomExists(roomId) {
  const room = await getRoomByIdRaw(roomId)
  if (!room) {
    throw createHttpError(404, 'Room not found.')
  }
  return room
}

async function buildRoomQuery({ search, status, roomTypeId, floorNo }) {
  const query = {}
  const normalizedSearch = String(search || '').trim()
  const normalizedStatus = normalizeStatus(status)

  if (normalizedStatus) {
    query.status = normalizedStatus
  }

  if (roomTypeId !== undefined && roomTypeId !== null && roomTypeId !== '') {
    query.roomTypeId = toNumber(roomTypeId)
  }

  if (floorNo !== undefined && floorNo !== null && floorNo !== '') {
    query.floorNo = toNumber(floorNo)
  }

  if (normalizedSearch) {
    const regex = new RegExp(escapeRegex(normalizedSearch), 'i')
    const matchingRoomTypeIds = await RoomType.find({ name: regex }).distinct('id')
    query.$or = [
      { roomNumber: regex },
      { notes: regex },
      { roomTypeId: { $in: matchingRoomTypeIds } },
    ]
  }

  return query
}

async function getRooms(filters = {}) {
  const pagination = sanitizePagination({
    page: filters.page,
    limit: filters.limit,
  })

  const query = await buildRoomQuery({
    search: filters.search,
    status: filters.status,
    roomTypeId: filters.roomTypeId,
    floorNo: filters.floorNo,
  })

  const [total, rows] = await Promise.all([
    Room.countDocuments(query),
    Room.find(query)
      .sort({ createdAt: -1 })
      .skip(pagination.offset)
      .limit(pagination.limit)
      .lean(),
  ])

  const roomTypeIds = [...new Set(rows.map((room) => room.roomTypeId))]
  const roomTypesMap = await getRoomTypesMapByIds(roomTypeIds)

  return {
    rooms: rows.map((room) => mapRoomRow(room, roomTypesMap.get(room.roomTypeId))),
    pagination: {
      page: pagination.page,
      limit: pagination.limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / pagination.limit)),
    },
  }
}

async function getRoom(roomId) {
  const room = await ensureRoomExists(roomId)
  const normalizedRoomId = toNumber(roomId)

  const [totalBookings, activeBookings] = await Promise.all([
    Booking.countDocuments({ roomId: normalizedRoomId }),
    Booking.countDocuments({ roomId: normalizedRoomId, status: 'checked_in' }),
  ])

  return {
    ...room,
    bookingStats: {
      totalBookings: toNumber(totalBookings),
      activeBookings: toNumber(activeBookings),
    },
  }
}

async function createRoom(payload) {
  await ensureRoomTypeExists(payload.roomTypeId)

  const roomId = await getNextSequence('rooms')
  try {
    await Room.create({
      id: roomId,
      roomTypeId: toNumber(payload.roomTypeId),
      roomNumber: String(payload.roomNumber).trim(),
      floorNo: payload.floorNo ?? null,
      capacity: payload.capacity ?? 2,
      imageUrl: payload.imageUrl || null,
      status: normalizeStatus(payload.status) || 'available',
      notes: payload.notes || null,
    })
    return getRoomByIdRaw(roomId)
  } catch (error) {
    throw mapDbErrorToHttpError(error, 'Unable to create room.')
  }
}

async function updateRoom(roomId, payload) {
  const normalizedRoomId = toNumber(roomId)
  await ensureRoomExists(normalizedRoomId)

  if (Object.prototype.hasOwnProperty.call(payload, 'roomTypeId')) {
    await ensureRoomTypeExists(payload.roomTypeId)
  }

  const updates = {}
  if (Object.prototype.hasOwnProperty.call(payload, 'roomTypeId')) {
    updates.roomTypeId = toNumber(payload.roomTypeId)
  }
  if (Object.prototype.hasOwnProperty.call(payload, 'roomNumber')) {
    updates.roomNumber = String(payload.roomNumber).trim()
  }
  if (Object.prototype.hasOwnProperty.call(payload, 'floorNo')) {
    updates.floorNo = payload.floorNo ?? null
  }
  if (Object.prototype.hasOwnProperty.call(payload, 'capacity')) {
    updates.capacity = payload.capacity
  }
  if (Object.prototype.hasOwnProperty.call(payload, 'imageUrl')) {
    updates.imageUrl = payload.imageUrl || null
  }
  if (Object.prototype.hasOwnProperty.call(payload, 'notes')) {
    updates.notes = payload.notes || null
  }

  if (Object.prototype.hasOwnProperty.call(payload, 'status')) {
    const normalizedStatus = normalizeStatus(payload.status)
    if (!normalizedStatus) {
      throw createHttpError(400, 'Invalid room status.')
    }
    updates.status = normalizedStatus
  }

  if (Object.keys(updates).length) {
    try {
      await Room.updateOne(
        { id: normalizedRoomId },
        {
          $set: updates,
        },
      )
    } catch (error) {
      throw mapDbErrorToHttpError(error, 'Unable to update room.')
    }
  }

  return getRoomByIdRaw(normalizedRoomId)
}

async function updateRoomStatus(roomId, status) {
  const normalizedRoomId = toNumber(roomId)
  await ensureRoomExists(normalizedRoomId)

  const normalizedStatus = normalizeStatus(status)
  if (!normalizedStatus) {
    throw createHttpError(
      400,
      `Invalid room status. Allowed values: ${ROOM_STATUSES.join(', ')}.`,
    )
  }

  await Room.updateOne(
    { id: normalizedRoomId },
    {
      $set: {
        status: normalizedStatus,
      },
    },
  )

  return getRoomByIdRaw(normalizedRoomId)
}

async function deleteRoom(roomId) {
  const normalizedRoomId = toNumber(roomId)
  await ensureRoomExists(normalizedRoomId)

  const linkedBooking = await Booking.findOne({ roomId: normalizedRoomId }).select('id').lean()
  if (linkedBooking) {
    throw createHttpError(
      409,
      'Cannot delete this room because one or more bookings are linked to it.',
    )
  }

  await Room.deleteOne({ id: normalizedRoomId })
}

module.exports = {
  ROOM_STATUSES,
  getRooms,
  getRoom,
  createRoom,
  updateRoom,
  updateRoomStatus,
  deleteRoom,
}
