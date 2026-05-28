const bcrypt = require('bcryptjs')
const { connectDb, mongoose } = require('../src/config/db')
const {
  Booking,
  Guest,
  GuestNote,
  GuestPreference,
  HousekeepingTask,
  Invoice,
  MaintenanceRequest,
  Payment,
  Role,
  Room,
  RoomType,
  User,
  getNextSequence,
} = require('../src/models')
const { ensureDefaultRoles } = require('../src/services/authService')
const { recalculateRoomOperationalStatus } = require('../src/services/roomStatusService')

function dateAt(dayOffset, hour = 12) {
  const date = new Date()
  date.setHours(hour, 0, 0, 0)
  date.setDate(date.getDate() + dayOffset)
  return date
}

async function upsertSequenced(Model, sequenceName, query, payload) {
  const existing = await Model.findOne(query).select('id').lean()
  if (existing) {
    await Model.updateOne({ id: existing.id }, { $set: payload })
    return Model.findOne({ id: existing.id }).lean()
  }

  const id = await getNextSequence(sequenceName)
  return Model.create({ id, ...payload })
}

async function getRoleId(roleName) {
  const role = await Role.findOne({ name: roleName }).select('id').lean()
  if (!role) {
    throw new Error(`Missing role: ${roleName}`)
  }
  return role.id
}

async function seedStaffUsers() {
  const passwordHash = await bcrypt.hash('Demo@123456', 10)
  const users = [
    {
      role: 'manager',
      fullName: 'Demo Manager',
      email: 'manager.demo@nemnidhi.in',
      phone: '+919900000101',
    },
    {
      role: 'receptionist',
      fullName: 'Demo Receptionist',
      email: 'reception.demo@nemnidhi.in',
      phone: '+919900000102',
    },
    {
      role: 'housekeeping',
      fullName: 'Demo Housekeeping',
      email: 'housekeeping.demo@nemnidhi.in',
      phone: '+919900000103',
    },
  ]

  const seeded = {}
  for (const user of users) {
    const roleId = await getRoleId(user.role)
    const record = await upsertSequenced(User, 'users', { email: user.email }, {
      roleId,
      fullName: user.fullName,
      email: user.email,
      phone: user.phone,
      passwordHash,
      status: 'active',
    })
    seeded[user.role] = record
  }

  return seeded
}

async function seedRoomTypes() {
  const types = [
    {
      name: 'Demo Deluxe Suite',
      description: 'Spacious suite with balcony, premium bedding, and city view.',
      basePrice: 6200,
      maxOccupancy: 3,
    },
    {
      name: 'Demo Executive Room',
      description: 'Quiet business room with workstation and fast Wi-Fi.',
      basePrice: 4200,
      maxOccupancy: 2,
    },
    {
      name: 'Demo Family Villa',
      description: 'Large family stay with living area and two queen beds.',
      basePrice: 8800,
      maxOccupancy: 5,
    },
  ]

  const seeded = {}
  for (const type of types) {
    const record = await upsertSequenced(RoomType, 'room_types', { name: type.name }, type)
    seeded[type.name] = record
  }

  return seeded
}

async function seedRooms(roomTypes) {
  const rooms = [
    ['D-101', 'Demo Deluxe Suite', 1, 3],
    ['D-102', 'Demo Deluxe Suite', 1, 3],
    ['E-201', 'Demo Executive Room', 2, 2],
    ['E-202', 'Demo Executive Room', 2, 2],
    ['F-301', 'Demo Family Villa', 3, 5],
    ['F-302', 'Demo Family Villa', 3, 5],
  ]

  const seeded = {}
  for (const [roomNumber, typeName, floorNo, capacity] of rooms) {
    const record = await upsertSequenced(Room, 'rooms', { roomNumber }, {
      roomTypeId: roomTypes[typeName].id,
      roomNumber,
      floorNo,
      capacity,
      imageUrl: null,
      status: 'available',
      notes: 'Demo room seeded for testing HMS workflows.',
    })
    seeded[roomNumber] = record
  }

  return seeded
}

async function seedGuests() {
  const guests = [
    {
      firstName: 'Aarav',
      lastName: 'Mehta',
      email: 'aarav.demo@example.com',
      phone: '+919800000101',
      gender: 'male',
      nationality: 'Indian',
      idDocumentType: 'Aadhaar',
      idDocumentNumber: 'DEMO-AADHAAR-101',
      city: 'Jaipur',
      state: 'Rajasthan',
      country: 'India',
      postalCode: '302001',
      isVip: true,
      vipSince: dateAt(-90),
    },
    {
      firstName: 'Priya',
      lastName: 'Sharma',
      email: 'priya.demo@example.com',
      phone: '+919800000102',
      gender: 'female',
      nationality: 'Indian',
      idDocumentType: 'Passport',
      idDocumentNumber: 'DEMO-PASSPORT-102',
      city: 'Delhi',
      state: 'Delhi',
      country: 'India',
      postalCode: '110001',
      isVip: false,
    },
    {
      firstName: 'Rohan',
      lastName: 'Kapoor',
      email: 'rohan.demo@example.com',
      phone: '+919800000103',
      gender: 'male',
      nationality: 'Indian',
      idDocumentType: 'Driving License',
      idDocumentNumber: 'DEMO-DL-103',
      city: 'Mumbai',
      state: 'Maharashtra',
      country: 'India',
      postalCode: '400001',
      isVip: false,
    },
    {
      firstName: 'Ananya',
      lastName: 'Iyer',
      email: 'ananya.demo@example.com',
      phone: '+919800000104',
      gender: 'female',
      nationality: 'Indian',
      idDocumentType: 'Aadhaar',
      idDocumentNumber: 'DEMO-AADHAAR-104',
      city: 'Bengaluru',
      state: 'Karnataka',
      country: 'India',
      postalCode: '560001',
      isVip: true,
      vipSince: dateAt(-30),
    },
  ]

  const seeded = {}
  for (const guest of guests) {
    const record = await upsertSequenced(Guest, 'guests', { email: guest.email }, {
      ...guest,
      status: 'active',
      addressLine1: 'Demo address line 1',
      addressLine2: null,
    })
    seeded[guest.email] = record
  }

  return seeded
}

async function seedGuestDetails(guests, staff) {
  const rows = [
    [guests['aarav.demo@example.com'].id, 'pillow', 'Extra firm pillow'],
    [guests['priya.demo@example.com'].id, 'meal', 'Vegetarian breakfast'],
    [guests['ananya.demo@example.com'].id, 'floor', 'Prefers higher floor'],
  ]

  for (const [guestId, preferenceKey, preferenceValue] of rows) {
    await upsertSequenced(GuestPreference, 'guest_preferences', { guestId, preferenceKey }, {
      guestId,
      preferenceKey,
      preferenceValue,
      createdByUserId: staff.receptionist.id,
    })
  }

  await upsertSequenced(GuestNote, 'guest_notes', {
    guestId: guests['aarav.demo@example.com'].id,
    note: 'Demo guest prefers quick check-in and airport pickup.',
  }, {
    guestId: guests['aarav.demo@example.com'].id,
    staffUserId: staff.manager.id,
    note: 'Demo guest prefers quick check-in and airport pickup.',
  })
}

async function seedBookings(guests, rooms, staff) {
  const bookings = [
    {
      bookingCode: 'DEMO-BKG-CHECKIN',
      guestId: guests['aarav.demo@example.com'].id,
      roomId: rooms['D-101'].id,
      checkInDate: dateAt(-1, 14),
      checkOutDate: dateAt(2, 11),
      checkInAt: dateAt(-1, 15),
      status: 'checked_in',
      bookingSource: 'website',
      totalAmount: 18600,
      discountAmount: 1200,
      taxAmount: 2088,
      finalAmount: 19488,
      paymentStatus: 'partial',
      paidAmount: 10000,
      adults: 2,
      children: 1,
      specialRequests: 'Airport pickup and early breakfast.',
    },
    {
      bookingCode: 'DEMO-BKG-CONFIRMED',
      guestId: guests['priya.demo@example.com'].id,
      roomId: rooms['E-201'].id,
      checkInDate: dateAt(1, 14),
      checkOutDate: dateAt(4, 11),
      status: 'confirmed',
      bookingSource: 'phone',
      totalAmount: 12600,
      discountAmount: 500,
      taxAmount: 1452,
      finalAmount: 13552,
      paymentStatus: 'partial',
      paidAmount: 5000,
      adults: 2,
      children: 0,
      specialRequests: 'Quiet room away from elevator.',
    },
    {
      bookingCode: 'DEMO-BKG-CHECKOUT',
      guestId: guests['rohan.demo@example.com'].id,
      roomId: rooms['D-102'].id,
      checkInDate: dateAt(-6, 14),
      checkOutDate: dateAt(-3, 11),
      checkInAt: dateAt(-6, 16),
      checkOutAt: dateAt(-3, 10),
      status: 'checked_out',
      bookingSource: 'walk_in',
      totalAmount: 18600,
      discountAmount: 0,
      taxAmount: 2232,
      finalAmount: 20832,
      paymentStatus: 'paid',
      paidAmount: 20832,
      adults: 1,
      children: 0,
      specialRequests: null,
    },
    {
      bookingCode: 'DEMO-BKG-FUTURE',
      guestId: guests['ananya.demo@example.com'].id,
      roomId: rooms['F-301'].id,
      checkInDate: dateAt(7, 14),
      checkOutDate: dateAt(10, 11),
      status: 'pending',
      bookingSource: 'ota',
      totalAmount: 26400,
      discountAmount: 2000,
      taxAmount: 2928,
      finalAmount: 27328,
      paymentStatus: 'pending',
      paidAmount: 0,
      adults: 2,
      children: 2,
      specialRequests: 'Family setup with extra towels.',
    },
  ]

  const seeded = {}
  for (const booking of bookings) {
    const record = await upsertSequenced(Booking, 'bookings', { bookingCode: booking.bookingCode }, {
      ...booking,
      createdByUserId: staff.receptionist.id,
    })
    seeded[booking.bookingCode] = record
  }

  return seeded
}

async function seedPaymentsAndInvoices(bookings, staff) {
  const payments = [
    ['DEMO-PAY-CHECKIN-ADVANCE', 'DEMO-BKG-CHECKIN', 10000, 'upi', 'paid'],
    ['DEMO-PAY-CONFIRMED-ADVANCE', 'DEMO-BKG-CONFIRMED', 5000, 'card', 'paid'],
    ['DEMO-PAY-CHECKOUT-FULL', 'DEMO-BKG-CHECKOUT', 20832, 'cash', 'paid'],
  ]

  for (const [transactionReference, bookingCode, amount, paymentMethod, status] of payments) {
    const booking = bookings[bookingCode]
    await upsertSequenced(Payment, 'payments', { transactionReference }, {
      bookingId: booking.id,
      guestId: booking.guestId,
      amount,
      paymentMethod,
      paymentDate: dateAt(-1, 16),
      transactionReference,
      status,
      processedByUserId: staff.receptionist.id,
      notes: 'Demo payment seeded for reports.',
    })
  }

  for (const booking of Object.values(bookings)) {
    const invoiceNumber = `DEMO-INV-${booking.bookingCode.replace('DEMO-BKG-', '')}`
    await upsertSequenced(Invoice, 'invoices', { invoiceNumber }, {
      invoiceNumber,
      bookingId: booking.id,
      guestId: booking.guestId,
      issuedDate: dateAt(0, 10),
      dueDate: dateAt(7, 10),
      subtotal: booking.totalAmount,
      taxAmount: booking.taxAmount,
      discountAmount: booking.discountAmount,
      totalAmount: booking.finalAmount,
      balanceDue: Math.max(booking.finalAmount - booking.paidAmount, 0),
      status: booking.paymentStatus === 'paid' ? 'paid' : 'issued',
      notes: 'Demo invoice generated by seed data.',
    })
  }
}

async function seedOperations(rooms, bookings, staff) {
  const tasks = [
    ['DEMO-HK-D102', rooms['D-102'].id, bookings['DEMO-BKG-CHECKOUT'].id, 'cleaning', 'high', 'completed', dateAt(-3, 13), dateAt(-3, 15)],
    ['DEMO-HK-E202', rooms['E-202'].id, null, 'inspection', 'medium', 'pending', dateAt(0, 16), null],
    ['DEMO-HK-F301', rooms['F-301'].id, bookings['DEMO-BKG-FUTURE'].id, 'turndown', 'medium', 'pending', dateAt(7, 17), null],
  ]

  for (const [code, roomId, bookingId, taskType, priority, status, scheduledFor, completedAt] of tasks) {
    await upsertSequenced(HousekeepingTask, 'housekeeping_tasks', { notes: code }, {
      roomId,
      bookingId,
      taskType,
      priority,
      status,
      scheduledFor,
      completedAt,
      assignedToUserId: staff.housekeeping.id,
      notes: code,
      createdByUserId: staff.manager.id,
    })
  }

  await upsertSequenced(MaintenanceRequest, 'maintenance_requests', {
    description: 'DEMO-MAINT-F302: AC cooling is weak in the family villa.',
  }, {
    roomId: rooms['F-302'].id,
    reportedByUserId: staff.receptionist.id,
    issueCategory: 'hvac',
    description: 'DEMO-MAINT-F302: AC cooling is weak in the family villa.',
    priority: 'high',
    status: 'open',
    reportedAt: dateAt(0, 9),
    resolvedAt: null,
    assignedToUserId: staff.manager.id,
  })
}

async function main() {
  await connectDb()
  await ensureDefaultRoles()

  const staff = await seedStaffUsers()
  const roomTypes = await seedRoomTypes()
  const rooms = await seedRooms(roomTypes)
  const guests = await seedGuests()
  await seedGuestDetails(guests, staff)
  const bookings = await seedBookings(guests, rooms, staff)
  await seedPaymentsAndInvoices(bookings, staff)
  await seedOperations(rooms, bookings, staff)

  for (const room of Object.values(rooms)) {
    await recalculateRoomOperationalStatus(room.id)
  }

  const counts = {
    users: await User.countDocuments({ email: /\.demo@nemnidhi\.in$/ }),
    roomTypes: await RoomType.countDocuments({ name: /^Demo / }),
    rooms: await Room.countDocuments({ roomNumber: /^D-|^E-|^F-/ }),
    guests: await Guest.countDocuments({ email: /\.demo@example\.com$/ }),
    bookings: await Booking.countDocuments({ bookingCode: /^DEMO-BKG-/ }),
    payments: await Payment.countDocuments({ transactionReference: /^DEMO-PAY-/ }),
    invoices: await Invoice.countDocuments({ invoiceNumber: /^DEMO-INV-/ }),
    housekeepingTasks: await HousekeepingTask.countDocuments({ notes: /^DEMO-HK-/ }),
    maintenanceRequests: await MaintenanceRequest.countDocuments({ description: /^DEMO-MAINT-/ }),
  }

  console.log('Demo data seeded successfully.')
  console.table(counts)
}

main()
  .catch((error) => {
    console.error(error)
    process.exitCode = 1
  })
  .finally(async () => {
    await mongoose.connection.close()
  })
