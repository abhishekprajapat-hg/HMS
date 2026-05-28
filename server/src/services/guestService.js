const { Booking, Guest, GuestNote, GuestPreference, Room, User, getNextSequence } = require('../models')
const { createHttpError } = require('../utils/httpError')

const GUEST_STATUSES = ['active', 'inactive', 'blacklisted']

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
  const offset = (safePage - 1) * safeLimit
  return { page: safePage, limit: safeLimit, offset }
}

function normalizeBoolean(value) {
  if (typeof value === 'boolean') {
    return value
  }
  if (value === '1' || value === 1 || value === 'true') {
    return true
  }
  if (value === '0' || value === 0 || value === 'false') {
    return false
  }
  return null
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

function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function mapGuestRow(row) {
  return {
    id: row.id,
    firstName: row.firstName,
    lastName: row.lastName,
    fullName: `${row.firstName} ${row.lastName}`.trim(),
    email: row.email,
    phone: row.phone,
    dateOfBirth: formatDateOnly(row.dateOfBirth),
    gender: row.gender,
    nationality: row.nationality,
    idDocumentType: row.idDocumentType,
    idDocumentNumber: row.idDocumentNumber,
    addressLine1: row.addressLine1,
    addressLine2: row.addressLine2,
    city: row.city,
    state: row.state,
    country: row.country,
    postalCode: row.postalCode,
    status: row.status,
    isVip: Boolean(row.isVip),
    vipSince: row.vipSince,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  }
}

async function getGuestByIdRaw(guestId) {
  const normalizedGuestId = toNumber(guestId, NaN)
  if (Number.isNaN(normalizedGuestId)) {
    return null
  }
  return Guest.findOne({ id: normalizedGuestId }).lean()
}

async function ensureGuestExists(guestId) {
  const guest = await getGuestByIdRaw(guestId)
  if (!guest) {
    throw createHttpError(404, 'Guest not found.')
  }
  return guest
}

function mapDuplicateErrorToMessage(error, fallbackMessage) {
  if (error?.code !== 11000) {
    return fallbackMessage
  }

  if (error?.keyPattern?.email) {
    return 'Email already exists.'
  }
  if (error?.keyPattern?.phone) {
    return 'Phone number already exists.'
  }
  if (error?.keyPattern?.idDocumentNumber) {
    return 'ID document number already exists.'
  }
  return fallbackMessage
}

async function createGuest(payload) {
  const isVip = normalizeBoolean(payload.isVip) || false
  const guestId = await getNextSequence('guests')

  try {
    await Guest.create({
      id: guestId,
      firstName: payload.firstName,
      lastName: payload.lastName,
      email: payload.email || null,
      phone: payload.phone || null,
      dateOfBirth: payload.dateOfBirth || null,
      gender: payload.gender || null,
      nationality: payload.nationality || null,
      idDocumentType: payload.idDocumentType || null,
      idDocumentNumber: payload.idDocumentNumber || null,
      addressLine1: payload.addressLine1 || null,
      addressLine2: payload.addressLine2 || null,
      city: payload.city || null,
      state: payload.state || null,
      country: payload.country || null,
      postalCode: payload.postalCode || null,
      status: payload.status || 'active',
      isVip,
      vipSince: isVip ? new Date() : null,
    })
  } catch (error) {
    if (error?.code === 11000) {
      throw createHttpError(409, mapDuplicateErrorToMessage(error, 'Unable to create guest.'))
    }
    throw createHttpError(500, 'Unable to create guest.')
  }

  const guest = await getGuestByIdRaw(guestId)
  return mapGuestRow(guest)
}

async function buildGuestQuery({ search, status, vip }) {
  const query = {}

  if (search) {
    const regex = new RegExp(escapeRegex(search), 'i')
    query.$or = [
      { firstName: regex },
      { lastName: regex },
      { email: regex },
      { phone: regex },
    ]
  }

  if (status && GUEST_STATUSES.includes(status)) {
    query.status = status
  }

  if (vip !== null) {
    query.isVip = vip
  }

  return query
}

async function getGuests({ search = '', page = 1, limit = 10, status, vip }) {
  const pagination = sanitizePagination({ page, limit })
  const normalizedVip = normalizeBoolean(vip)
  const normalizedSearch = String(search || '').trim()
  const query = await buildGuestQuery({
    search: normalizedSearch,
    status,
    vip: normalizedVip,
  })

  const [total, rows] = await Promise.all([
    Guest.countDocuments(query),
    Guest.find(query)
      .sort({ createdAt: -1 })
      .skip(pagination.offset)
      .limit(pagination.limit)
      .lean(),
  ])

  return {
    guests: rows.map(mapGuestRow),
    pagination: {
      page: pagination.page,
      limit: pagination.limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / pagination.limit)),
    },
  }
}

async function getGuestProfile(guestId) {
  const guest = await ensureGuestExists(guestId)
  const [preferences, notes] = await Promise.all([
    getGuestPreferences(guestId),
    getGuestNotes(guestId),
  ])

  return {
    ...mapGuestRow(guest),
    preferences,
    notes,
  }
}

async function updateGuest(guestId, payload) {
  const normalizedGuestId = toNumber(guestId)
  const guest = await ensureGuestExists(normalizedGuestId)
  const updates = {}

  const updateMapping = [
    ['firstName', 'firstName'],
    ['lastName', 'lastName'],
    ['email', 'email'],
    ['phone', 'phone'],
    ['dateOfBirth', 'dateOfBirth'],
    ['gender', 'gender'],
    ['nationality', 'nationality'],
    ['idDocumentType', 'idDocumentType'],
    ['idDocumentNumber', 'idDocumentNumber'],
    ['addressLine1', 'addressLine1'],
    ['addressLine2', 'addressLine2'],
    ['city', 'city'],
    ['state', 'state'],
    ['country', 'country'],
    ['postalCode', 'postalCode'],
    ['status', 'status'],
  ]

  updateMapping.forEach(([payloadKey, fieldName]) => {
    if (Object.prototype.hasOwnProperty.call(payload, payloadKey)) {
      updates[fieldName] = payload[payloadKey] || null
    }
  })

  if (Object.prototype.hasOwnProperty.call(payload, 'isVip')) {
    const normalizedVip = normalizeBoolean(payload.isVip)
    if (normalizedVip !== null) {
      updates.isVip = normalizedVip
      if (normalizedVip && !guest.isVip) {
        updates.vipSince = new Date()
      } else if (!normalizedVip) {
        updates.vipSince = null
      }
    }
  }

  if (Object.keys(updates).length) {
    try {
      await Guest.updateOne(
        { id: normalizedGuestId },
        {
          $set: updates,
        },
      )
    } catch (error) {
      if (error?.code === 11000) {
        throw createHttpError(409, mapDuplicateErrorToMessage(error, 'Unable to update guest.'))
      }
      throw createHttpError(500, 'Unable to update guest.')
    }
  }

  const updatedGuest = await getGuestByIdRaw(normalizedGuestId)
  return mapGuestRow(updatedGuest)
}

async function deactivateGuest(guestId) {
  const normalizedGuestId = toNumber(guestId)
  await ensureGuestExists(normalizedGuestId)
  await Guest.updateOne(
    { id: normalizedGuestId },
    {
      $set: {
        status: 'inactive',
      },
    },
  )
}

async function getGuestBookingHistory(guestId) {
  const normalizedGuestId = toNumber(guestId)
  await ensureGuestExists(normalizedGuestId)

  const bookings = await Booking.find({ guestId: normalizedGuestId })
    .sort({ createdAt: -1 })
    .lean()
  const roomIds = [...new Set(bookings.map((booking) => booking.roomId))]
  const rooms = await Room.find({ id: { $in: roomIds } }).select('id roomNumber').lean()
  const roomById = rooms.reduce((accumulator, room) => {
    accumulator.set(room.id, room.roomNumber)
    return accumulator
  }, new Map())

  return bookings.map((booking) => ({
    id: booking.id,
    bookingCode: booking.bookingCode,
    roomNumber: roomById.get(booking.roomId) || null,
    checkInDate: formatDateOnly(booking.checkInDate),
    checkOutDate: formatDateOnly(booking.checkOutDate),
    status: booking.status,
    bookingSource: booking.bookingSource,
    totalAmount: toNumber(booking.totalAmount),
    paidAmount: toNumber(booking.paidAmount),
  }))
}

async function getGuestPreferences(guestId) {
  const normalizedGuestId = toNumber(guestId)
  await ensureGuestExists(normalizedGuestId)

  const preferences = await GuestPreference.find({ guestId: normalizedGuestId })
    .sort({ updatedAt: -1 })
    .lean()

  const createdByIds = [
    ...new Set(
      preferences
        .map((preference) => preference.createdByUserId)
        .filter((createdByUserId) => createdByUserId !== null),
    ),
  ]
  const users = await User.find({ id: { $in: createdByIds } }).select('id fullName').lean()
  const userById = users.reduce((accumulator, user) => {
    accumulator.set(user.id, user.fullName)
    return accumulator
  }, new Map())

  return preferences.map((preference) => ({
    id: preference.id,
    key: preference.preferenceKey,
    value: preference.preferenceValue,
    createdAt: preference.createdAt,
    updatedAt: preference.updatedAt,
    createdByUserId: preference.createdByUserId,
    createdByName: userById.get(preference.createdByUserId) || null,
  }))
}

async function addGuestPreference(guestId, payload, createdByUserId) {
  const normalizedGuestId = toNumber(guestId)
  await ensureGuestExists(normalizedGuestId)
  const normalizedKey = String(payload.preferenceKey || '').trim()
  const normalizedValue = String(payload.preferenceValue || '').trim()

  const existingPreference = await GuestPreference.findOne({
    guestId: normalizedGuestId,
    preferenceKey: normalizedKey,
  })
    .select('id')
    .lean()

  if (existingPreference) {
    await GuestPreference.updateOne(
      { id: existingPreference.id },
      {
        $set: {
          preferenceValue: normalizedValue,
          createdByUserId: createdByUserId || null,
        },
      },
    )
  } else {
    await GuestPreference.create({
      id: await getNextSequence('guest_preferences'),
      guestId: normalizedGuestId,
      preferenceKey: normalizedKey,
      preferenceValue: normalizedValue,
      createdByUserId: createdByUserId || null,
    })
  }

  return getGuestPreferences(normalizedGuestId)
}

async function getGuestNotes(guestId) {
  const normalizedGuestId = toNumber(guestId)
  await ensureGuestExists(normalizedGuestId)

  const notes = await GuestNote.find({ guestId: normalizedGuestId }).sort({ createdAt: -1 }).lean()
  const staffUserIds = [
    ...new Set(notes.map((note) => note.staffUserId).filter((staffUserId) => staffUserId !== null)),
  ]
  const users = await User.find({ id: { $in: staffUserIds } }).select('id fullName').lean()
  const userById = users.reduce((accumulator, user) => {
    accumulator.set(user.id, user.fullName)
    return accumulator
  }, new Map())

  return notes.map((note) => ({
    id: note.id,
    note: note.note,
    staffUserId: note.staffUserId,
    staffName: userById.get(note.staffUserId) || null,
    createdAt: note.createdAt,
    updatedAt: note.updatedAt,
  }))
}

async function addGuestNote(guestId, payload, staffUserId) {
  const normalizedGuestId = toNumber(guestId)
  await ensureGuestExists(normalizedGuestId)
  await GuestNote.create({
    id: await getNextSequence('guest_notes'),
    guestId: normalizedGuestId,
    staffUserId: staffUserId || null,
    note: payload.note,
  })

  return getGuestNotes(normalizedGuestId)
}

async function setGuestVipStatus(guestId, isVip) {
  const normalizedGuestId = toNumber(guestId)
  const guest = await ensureGuestExists(normalizedGuestId)
  const normalizedVip = normalizeBoolean(isVip)
  if (normalizedVip === null) {
    throw createHttpError(400, 'Invalid VIP status value.')
  }

  await Guest.updateOne(
    { id: normalizedGuestId },
    {
      $set: {
        isVip: normalizedVip,
        vipSince: normalizedVip ? guest.vipSince || new Date() : null,
      },
    },
  )

  const updatedGuest = await getGuestByIdRaw(normalizedGuestId)
  return mapGuestRow(updatedGuest)
}

module.exports = {
  createGuest,
  getGuests,
  getGuestProfile,
  updateGuest,
  deactivateGuest,
  getGuestBookingHistory,
  getGuestPreferences,
  addGuestPreference,
  getGuestNotes,
  addGuestNote,
  setGuestVipStatus,
}
