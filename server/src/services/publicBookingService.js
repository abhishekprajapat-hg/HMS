const { Booking, Room, RoomType } = require('../models')
const { createHttpError } = require('../utils/httpError')

const ACTIVE_BOOKING_STATUSES = ['pending', 'confirmed', 'checked_in']
const PUBLIC_DISABLED_ROOM_STATUSES = ['maintenance']

function toNumber(value, defaultValue = 0) {
  const parsed = Number(value)
  if (Number.isNaN(parsed)) {
    return defaultValue
  }
  return parsed
}

function sanitizePagination({ page = 1, limit = 9 }) {
  const safePage = Math.max(1, toNumber(page, 1))
  const safeLimit = Math.min(60, Math.max(1, toNumber(limit, 9)))
  return {
    page: safePage,
    limit: safeLimit,
    offset: (safePage - 1) * safeLimit,
  }
}

function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function formatDateOnly(value) {
  if (!value) {
    return null
  }
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) {
    return null
  }
  return date.toISOString().slice(0, 10)
}

function parseDate(value, label) {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) {
    throw createHttpError(400, `${label} must be a valid date.`)
  }
  return date
}

function normalizeBoolean(value, defaultValue = false) {
  if (value === undefined || value === null || value === '') {
    return defaultValue
  }
  return ['1', 'true', 'yes', 'on'].includes(String(value).trim().toLowerCase())
}

function normalizeDateRange(checkInDate, checkOutDate) {
  const hasCheckIn = Boolean(checkInDate)
  const hasCheckOut = Boolean(checkOutDate)

  if (!hasCheckIn && !hasCheckOut) {
    return null
  }

  if (!hasCheckIn || !hasCheckOut) {
    throw createHttpError(400, 'Both checkInDate and checkOutDate are required together.')
  }

  const checkIn = parseDate(checkInDate, 'checkInDate')
  const checkOut = parseDate(checkOutDate, 'checkOutDate')

  if (checkOut <= checkIn) {
    throw createHttpError(400, 'checkOutDate must be after checkInDate.')
  }

  return { checkIn, checkOut }
}

async function buildRoomQuery({ search, roomTypeId, guests }) {
  const query = {
    status: { $nin: PUBLIC_DISABLED_ROOM_STATUSES },
  }

  if (roomTypeId !== undefined && roomTypeId !== null && roomTypeId !== '') {
    const normalizedRoomTypeId = toNumber(roomTypeId, NaN)
    if (Number.isNaN(normalizedRoomTypeId)) {
      throw createHttpError(400, 'roomTypeId must be a positive number.')
    }
    query.roomTypeId = normalizedRoomTypeId
  }

  if (guests !== undefined && guests !== null && guests !== '') {
    const normalizedGuests = toNumber(guests, NaN)
    if (Number.isNaN(normalizedGuests) || normalizedGuests < 1) {
      throw createHttpError(400, 'guests must be a positive number.')
    }
    query.capacity = { $gte: normalizedGuests }
  }

  const normalizedSearch = String(search || '').trim()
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

async function findUnavailableRoomIds({ checkIn, checkOut, roomIds }) {
  if (!roomIds.length) {
    return new Set()
  }

  const conflicts = await Booking.find({
    roomId: { $in: roomIds },
    status: { $in: ACTIVE_BOOKING_STATUSES },
    checkInDate: { $lt: checkOut },
    checkOutDate: { $gt: checkIn },
  })
    .select('roomId')
    .lean()

  return new Set(conflicts.map((item) => item.roomId))
}

function mapRoomPublicView(room, roomType, availableForDates) {
  return {
    id: room.id,
    roomNumber: room.roomNumber,
    floorNo: room.floorNo,
    capacity: toNumber(room.capacity, 2),
    imageUrl: room.imageUrl || null,
    status: room.status,
    notes: room.notes,
    roomType: roomType
      ? {
          id: roomType.id,
          name: roomType.name,
          description: roomType.description,
          basePrice: toNumber(roomType.basePrice),
          maxOccupancy: toNumber(roomType.maxOccupancy, 2),
        }
      : null,
    availableForDates: availableForDates === null ? null : Boolean(availableForDates),
    createdAt: room.createdAt,
    updatedAt: room.updatedAt,
  }
}

async function getPublicRooms(filters = {}) {
  const pagination = sanitizePagination({
    page: filters.page,
    limit: filters.limit,
  })

  const dateRange = normalizeDateRange(filters.checkInDate, filters.checkOutDate)
  const query = await buildRoomQuery({
    search: filters.search,
    roomTypeId: filters.roomTypeId,
    guests: filters.guests,
  })

  const availableOnly = normalizeBoolean(filters.availableOnly, false)

  if (dateRange && availableOnly) {
    const roomIds = await Room.find(query).distinct('id')
    const unavailableRoomIds = await findUnavailableRoomIds({
      checkIn: dateRange.checkIn,
      checkOut: dateRange.checkOut,
      roomIds,
    })

    if (unavailableRoomIds.size) {
      query.id = { $nin: [...unavailableRoomIds] }
    }
  }

  const [total, rows] = await Promise.all([
    Room.countDocuments(query),
    Room.find(query)
      .sort({ roomNumber: 1 })
      .skip(pagination.offset)
      .limit(pagination.limit)
      .lean(),
  ])

  const roomTypeIds = [...new Set(rows.map((room) => room.roomTypeId))]
  const roomTypes = await RoomType.find({ id: { $in: roomTypeIds } }).lean()
  const roomTypeMap = roomTypes.reduce((accumulator, roomType) => {
    accumulator.set(roomType.id, roomType)
    return accumulator
  }, new Map())

  let unavailableRoomIds = new Set()
  if (dateRange) {
    unavailableRoomIds = await findUnavailableRoomIds({
      checkIn: dateRange.checkIn,
      checkOut: dateRange.checkOut,
      roomIds: rows.map((item) => item.id),
    })
  }

  return {
    rooms: rows.map((room) =>
      mapRoomPublicView(
        room,
        roomTypeMap.get(room.roomTypeId),
        dateRange ? !unavailableRoomIds.has(room.id) : null,
      ),
    ),
    pagination: {
      page: pagination.page,
      limit: pagination.limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / pagination.limit)),
    },
    filters: {
      checkInDate: formatDateOnly(dateRange?.checkIn),
      checkOutDate: formatDateOnly(dateRange?.checkOut),
      availableOnly,
    },
  }
}

async function getPublicRoomById(roomId, filters = {}) {
  const normalizedRoomId = toNumber(roomId, NaN)
  if (Number.isNaN(normalizedRoomId) || normalizedRoomId < 1) {
    throw createHttpError(400, 'Room id must be a positive number.')
  }

  const room = await Room.findOne({
    id: normalizedRoomId,
    status: { $nin: PUBLIC_DISABLED_ROOM_STATUSES },
  }).lean()
  if (!room) {
    throw createHttpError(404, 'Room not found.')
  }

  const roomType = await RoomType.findOne({ id: room.roomTypeId }).lean()
  const dateRange = normalizeDateRange(filters.checkInDate, filters.checkOutDate)

  let availableForDates = null
  if (dateRange) {
    const unavailableRoomIds = await findUnavailableRoomIds({
      checkIn: dateRange.checkIn,
      checkOut: dateRange.checkOut,
      roomIds: [room.id],
    })
    availableForDates = !unavailableRoomIds.has(room.id)
  }

  return {
    room: mapRoomPublicView(room, roomType, availableForDates),
    filters: {
      checkInDate: formatDateOnly(dateRange?.checkIn),
      checkOutDate: formatDateOnly(dateRange?.checkOut),
    },
  }
}

module.exports = {
  getPublicRooms,
  getPublicRoomById,
}
