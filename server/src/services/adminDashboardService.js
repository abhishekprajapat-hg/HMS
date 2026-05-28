const { Booking, Guest, Invoice, Payment, Room } = require('../models')

function toNumber(value) {
  if (value === null || value === undefined) {
    return 0
  }
  const converted = Number(value)
  return Number.isNaN(converted) ? 0 : converted
}

function getMonthKey(date) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  return `${year}-${month}`
}

function getMonthLabel(date) {
  return date.toLocaleString('en-US', { month: 'short', year: 'numeric' })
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

function buildRecentMonths(monthCount) {
  const currentDate = new Date()
  const months = []

  for (let offset = monthCount - 1; offset >= 0; offset -= 1) {
    const date = new Date(currentDate.getFullYear(), currentDate.getMonth() - offset, 1)
    months.push({
      key: getMonthKey(date),
      month: getMonthLabel(date),
      revenue: 0,
    })
  }

  return months
}

async function getSummaryCards() {
  const [totalRooms, availableRooms, occupiedRooms, totalBookings] = await Promise.all([
    Room.countDocuments(),
    Room.countDocuments({ status: 'available' }),
    Room.countDocuments({ status: 'occupied' }),
    Booking.countDocuments(),
  ])

  const [revenueAggregate, pendingPaymentsAggregate] = await Promise.all([
    Payment.aggregate([
      {
        $match: {
          status: { $in: ['paid', 'partially_refunded'] },
        },
      },
      {
        $group: {
          _id: null,
          totalRevenue: { $sum: '$amount' },
        },
      },
    ]),
    Invoice.aggregate([
      {
        $match: {
          status: { $in: ['issued', 'overdue'] },
        },
      },
      {
        $group: {
          _id: null,
          pendingPayments: { $sum: '$balanceDue' },
        },
      },
    ]),
  ])

  return {
    totalRooms: toNumber(totalRooms),
    availableRooms: toNumber(availableRooms),
    occupiedRooms: toNumber(occupiedRooms),
    totalBookings: toNumber(totalBookings),
    revenue: toNumber(revenueAggregate[0]?.totalRevenue),
    pendingPayments: toNumber(pendingPaymentsAggregate[0]?.pendingPayments),
  }
}

async function getRecentBookings(limit = 8) {
  const bookings = await Booking.find({})
    .sort({ createdAt: -1 })
    .limit(limit)
    .lean()

  const guestIds = [...new Set(bookings.map((booking) => booking.guestId))]
  const roomIds = [...new Set(bookings.map((booking) => booking.roomId))]
  const [guests, rooms] = await Promise.all([
    Guest.find({ id: { $in: guestIds } }).select('id firstName lastName').lean(),
    Room.find({ id: { $in: roomIds } }).select('id roomNumber').lean(),
  ])

  const guestNamesById = guests.reduce((accumulator, guest) => {
    accumulator.set(guest.id, `${guest.firstName} ${guest.lastName}`.trim())
    return accumulator
  }, new Map())
  const roomNumbersById = rooms.reduce((accumulator, room) => {
    accumulator.set(room.id, room.roomNumber)
    return accumulator
  }, new Map())

  return bookings.map((booking) => ({
    id: booking.id,
    bookingCode: booking.bookingCode,
    guestName: guestNamesById.get(booking.guestId) || null,
    roomNumber: roomNumbersById.get(booking.roomId) || null,
    checkInDate: formatDateOnly(booking.checkInDate),
    checkOutDate: formatDateOnly(booking.checkOutDate),
    status: booking.status,
    totalAmount: toNumber(booking.totalAmount),
    paidAmount: toNumber(booking.paidAmount),
  }))
}

async function getOccupancyChartData() {
  const rows = await Room.aggregate([
    {
      $group: {
        _id: '$status',
        count: { $sum: 1 },
      },
    },
  ])

  const labels = {
    available: 'Available',
    booked: 'Booked',
    occupied: 'Occupied',
    cleaning: 'Cleaning',
    maintenance: 'Maintenance',
  }

  const defaultStatuses = Object.keys(labels).map((status) => ({
    status,
    label: labels[status],
    count: 0,
  }))

  if (!rows.length) {
    return defaultStatuses
  }

  const countsByStatus = rows.reduce((accumulator, row) => {
    accumulator[row._id] = toNumber(row.count)
    return accumulator
  }, {})

  return defaultStatuses.map((item) => ({
    ...item,
    count: countsByStatus[item.status] || 0,
  }))
}

async function getRevenueChartData(monthCount = 6) {
  const defaultMonths = buildRecentMonths(monthCount)
  const startDate = new Date()
  startDate.setDate(1)
  startDate.setHours(0, 0, 0, 0)
  startDate.setMonth(startDate.getMonth() - (monthCount - 1))

  const payments = await Payment.find({
    status: { $in: ['paid', 'partially_refunded'] },
    paymentDate: { $gte: startDate },
  })
    .select('amount paymentDate')
    .lean()

  const revenueByMonth = payments.reduce((accumulator, payment) => {
    const key = getMonthKey(new Date(payment.paymentDate))
    accumulator[key] = toNumber(accumulator[key]) + toNumber(payment.amount)
    return accumulator
  }, {})

  return defaultMonths.map((monthItem) => ({
    month: monthItem.month,
    revenue: revenueByMonth[monthItem.key] || 0,
  }))
}

module.exports = {
  getSummaryCards,
  getRecentBookings,
  getOccupancyChartData,
  getRevenueChartData,
}
