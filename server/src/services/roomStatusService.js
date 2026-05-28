const { Booking, HousekeepingTask, MaintenanceRequest, Room } = require('../models')

function toNumber(value, defaultValue = 0) {
  const parsed = Number(value)
  if (Number.isNaN(parsed)) {
    return defaultValue
  }
  return parsed
}

async function determineRoomOperationalStatus(roomId) {
  const normalizedRoomId = toNumber(roomId)
  const startOfToday = new Date()
  startOfToday.setHours(0, 0, 0, 0)

  const [openMaintenanceCount, activeCleaningCount, checkedInCount, bookedCount] =
    await Promise.all([
      MaintenanceRequest.countDocuments({
        roomId: normalizedRoomId,
        status: { $in: ['open', 'in_progress'] },
      }),
      HousekeepingTask.countDocuments({
        roomId: normalizedRoomId,
        status: { $in: ['pending', 'in_progress'] },
      }),
      Booking.countDocuments({
        roomId: normalizedRoomId,
        status: 'checked_in',
      }),
      Booking.countDocuments({
        roomId: normalizedRoomId,
        status: { $in: ['pending', 'confirmed'] },
        checkOutDate: { $gt: startOfToday },
      }),
    ])

  if (openMaintenanceCount > 0) {
    return 'maintenance'
  }

  if (activeCleaningCount > 0) {
    return 'cleaning'
  }

  if (checkedInCount > 0) {
    return 'occupied'
  }

  if (bookedCount > 0) {
    return 'booked'
  }

  return 'available'
}

async function recalculateRoomOperationalStatus(roomId) {
  const normalizedRoomId = toNumber(roomId)
  const status = await determineRoomOperationalStatus(normalizedRoomId)

  await Room.updateOne(
    { id: normalizedRoomId },
    {
      $set: {
        status,
      },
    },
  )

  return status
}

module.exports = {
  recalculateRoomOperationalStatus,
}
