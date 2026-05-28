const path = require('path')
const dotenv = require('dotenv')
const mysql = require('mysql2/promise')

dotenv.config({ path: path.resolve(__dirname, '../.env') })

const { mongoose, connectDb } = require('../src/config/db')
const {
  Role,
  User,
  Guest,
  GuestPreference,
  GuestNote,
  RoomType,
  Room,
  Booking,
  Payment,
  Invoice,
  Counter,
} = require('../src/models')

function toNumber(value, defaultValue = 0) {
  const parsed = Number(value)
  return Number.isNaN(parsed) ? defaultValue : parsed
}

function toDate(value) {
  if (value === null || value === undefined || value === '') {
    return null
  }
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) {
    return null
  }
  return date
}

function optionalValue(value) {
  if (value === null || value === undefined || value === '') {
    return undefined
  }
  return value
}

function cleanDoc(doc) {
  return Object.fromEntries(
    Object.entries(doc).filter(([, value]) => value !== undefined),
  )
}

function chunkArray(items, chunkSize = 500) {
  const chunks = []
  for (let index = 0; index < items.length; index += chunkSize) {
    chunks.push(items.slice(index, index + chunkSize))
  }
  return chunks
}

async function syncCounter(sequenceName, model) {
  const maxRecord = await model.findOne({}).sort({ id: -1 }).select('id').lean()
  const maxId = toNumber(maxRecord?.id, 0)
  await Counter.collection.updateOne(
    { _id: sequenceName },
    { $max: { seq: maxId } },
    { upsert: true },
  )
}

async function bulkUpsertById(model, docs) {
  if (!docs.length) {
    return
  }

  const operations = docs.map((doc) => ({
    updateOne: {
      filter: { id: doc.id },
      update: { $set: doc },
      upsert: true,
    },
  }))

  for (const chunk of chunkArray(operations, 500)) {
    await model.collection.bulkWrite(chunk, { ordered: false })
  }
}

async function migrateTable({
  mysqlPool,
  tableName,
  sql,
  model,
  sequenceName,
  mapRow,
}) {
  const [rows] = await mysqlPool.query(sql)
  const docs = rows.map((row) => cleanDoc(mapRow(row)))

  await bulkUpsertById(model, docs)
  await syncCounter(sequenceName, model)

  const mongoCount = await model.countDocuments()
  return {
    tableName,
    mysqlRows: rows.length,
    mongoRows: mongoCount,
  }
}

function getMysqlConfig() {
  return {
    host: process.env.MYSQL_HOST || process.env.DB_HOST || '127.0.0.1',
    port: toNumber(process.env.MYSQL_PORT || process.env.DB_PORT || 3306, 3306),
    user: process.env.MYSQL_USER || process.env.DB_USER || 'root',
    password: process.env.MYSQL_PASSWORD || process.env.DB_PASSWORD || '',
    database: process.env.MYSQL_DATABASE || process.env.DB_NAME || 'hotel_crm',
    waitForConnections: true,
    connectionLimit: 5,
    queueLimit: 0,
  }
}

async function runMigration() {
  const mysqlConfig = getMysqlConfig()
  const mysqlPool = mysql.createPool(mysqlConfig)
  const shouldResetTarget =
    String(process.env.MIGRATION_RESET_TARGET || 'true').trim().toLowerCase() === 'true'

  const migrationSteps = [
    { model: Role, sequenceName: 'roles' },
    { model: User, sequenceName: 'users' },
    { model: RoomType, sequenceName: 'room_types' },
    { model: Room, sequenceName: 'rooms' },
    { model: Guest, sequenceName: 'guests' },
    { model: GuestPreference, sequenceName: 'guest_preferences' },
    { model: GuestNote, sequenceName: 'guest_notes' },
    { model: Booking, sequenceName: 'bookings' },
    { model: Payment, sequenceName: 'payments' },
    { model: Invoice, sequenceName: 'invoices' },
  ]

  try {
    console.log('Connecting to MongoDB...')
    await connectDb()

    console.log('Checking MySQL connection...')
    await mysqlPool.query('SELECT 1 AS ok')

    if (shouldResetTarget) {
      console.log('Resetting target Mongo collections before migration...')
      for (const step of migrationSteps) {
        await step.model.deleteMany({})
      }
      await Counter.deleteMany({
        _id: {
          $in: migrationSteps.map((step) => step.sequenceName),
        },
      })
    }

    const report = []

    report.push(
      await migrateTable({
        mysqlPool,
        tableName: 'roles',
        sql: 'SELECT * FROM roles',
        model: Role,
        sequenceName: 'roles',
        mapRow: (row) => ({
          id: toNumber(row.id),
          name: row.name,
          description: row.description ?? null,
          createdAt: toDate(row.created_at),
          updatedAt: toDate(row.updated_at),
        }),
      }),
    )

    report.push(
      await migrateTable({
        mysqlPool,
        tableName: 'users',
        sql: 'SELECT * FROM users',
        model: User,
        sequenceName: 'users',
        mapRow: (row) => ({
          id: toNumber(row.id),
          roleId: toNumber(row.role_id),
          fullName: row.full_name,
          email: String(row.email || '').toLowerCase(),
          phone: optionalValue(row.phone),
          passwordHash: row.password_hash,
          status: row.status,
          lastLoginAt: toDate(row.last_login_at),
          createdAt: toDate(row.created_at),
          updatedAt: toDate(row.updated_at),
        }),
      }),
    )

    report.push(
      await migrateTable({
        mysqlPool,
        tableName: 'room_types',
        sql: 'SELECT * FROM room_types',
        model: RoomType,
        sequenceName: 'room_types',
        mapRow: (row) => ({
          id: toNumber(row.id),
          name: row.name,
          description: row.description ?? null,
          basePrice: toNumber(row.base_price, 0),
          maxOccupancy: toNumber(row.max_occupancy, 2),
          createdAt: toDate(row.created_at),
          updatedAt: toDate(row.updated_at),
        }),
      }),
    )

    report.push(
      await migrateTable({
        mysqlPool,
        tableName: 'rooms',
        sql: 'SELECT * FROM rooms',
        model: Room,
        sequenceName: 'rooms',
        mapRow: (row) => ({
          id: toNumber(row.id),
          roomTypeId: toNumber(row.room_type_id),
          roomNumber: row.room_number,
          floorNo: row.floor_no ?? null,
          capacity: toNumber(row.capacity, 2),
          status: row.status,
          notes: row.notes ?? null,
          createdAt: toDate(row.created_at),
          updatedAt: toDate(row.updated_at),
        }),
      }),
    )

    report.push(
      await migrateTable({
        mysqlPool,
        tableName: 'guests',
        sql: 'SELECT * FROM guests',
        model: Guest,
        sequenceName: 'guests',
        mapRow: (row) => ({
          id: toNumber(row.id),
          firstName: row.first_name,
          lastName: row.last_name,
          email: optionalValue(row.email ? String(row.email).toLowerCase() : null),
          phone: optionalValue(row.phone),
          dateOfBirth: toDate(row.date_of_birth),
          gender: row.gender ?? null,
          nationality: row.nationality ?? null,
          idDocumentType: row.id_document_type ?? null,
          idDocumentNumber: optionalValue(row.id_document_number),
          addressLine1: row.address_line1 ?? null,
          addressLine2: row.address_line2 ?? null,
          city: row.city ?? null,
          state: row.state ?? null,
          country: row.country ?? null,
          postalCode: row.postal_code ?? null,
          status: row.status,
          isVip: Boolean(row.is_vip),
          vipSince: toDate(row.vip_since),
          createdAt: toDate(row.created_at),
          updatedAt: toDate(row.updated_at),
        }),
      }),
    )

    report.push(
      await migrateTable({
        mysqlPool,
        tableName: 'guest_preferences',
        sql: 'SELECT * FROM guest_preferences',
        model: GuestPreference,
        sequenceName: 'guest_preferences',
        mapRow: (row) => ({
          id: toNumber(row.id),
          guestId: toNumber(row.guest_id),
          preferenceKey: row.preference_key,
          preferenceValue: row.preference_value,
          createdByUserId: row.created_by_user_id ? toNumber(row.created_by_user_id) : null,
          createdAt: toDate(row.created_at),
          updatedAt: toDate(row.updated_at),
        }),
      }),
    )

    report.push(
      await migrateTable({
        mysqlPool,
        tableName: 'guest_notes',
        sql: 'SELECT * FROM guest_notes',
        model: GuestNote,
        sequenceName: 'guest_notes',
        mapRow: (row) => ({
          id: toNumber(row.id),
          guestId: toNumber(row.guest_id),
          staffUserId: row.staff_user_id ? toNumber(row.staff_user_id) : null,
          note: row.note,
          createdAt: toDate(row.created_at),
          updatedAt: toDate(row.updated_at),
        }),
      }),
    )

    report.push(
      await migrateTable({
        mysqlPool,
        tableName: 'bookings',
        sql: 'SELECT * FROM bookings',
        model: Booking,
        sequenceName: 'bookings',
        mapRow: (row) => ({
          id: toNumber(row.id),
          bookingCode: row.booking_code,
          guestId: toNumber(row.guest_id),
          roomId: toNumber(row.room_id),
          checkInDate: toDate(row.check_in_date),
          checkOutDate: toDate(row.check_out_date),
          checkInAt: toDate(row.check_in_at),
          checkOutAt: toDate(row.check_out_at),
          adults: toNumber(row.adults, 1),
          children: toNumber(row.children, 0),
          status: row.status,
          bookingSource: row.booking_source || 'walk_in',
          totalAmount: toNumber(row.total_amount, 0),
          discountAmount: toNumber(row.discount_amount, 0),
          taxAmount: toNumber(row.tax_amount, 0),
          finalAmount: toNumber(row.final_amount, 0),
          paymentStatus: row.payment_status || 'pending',
          paidAmount: toNumber(row.paid_amount, 0),
          specialRequests: row.special_requests ?? null,
          createdByUserId: row.created_by_user_id ? toNumber(row.created_by_user_id) : null,
          createdAt: toDate(row.created_at),
          updatedAt: toDate(row.updated_at),
        }),
      }),
    )

    report.push(
      await migrateTable({
        mysqlPool,
        tableName: 'payments',
        sql: 'SELECT * FROM payments',
        model: Payment,
        sequenceName: 'payments',
        mapRow: (row) => ({
          id: toNumber(row.id),
          bookingId: toNumber(row.booking_id),
          guestId: row.guest_id ? toNumber(row.guest_id) : null,
          amount: toNumber(row.amount, 0),
          paymentMethod: row.payment_method || 'cash',
          paymentDate: toDate(row.payment_date),
          transactionReference: optionalValue(row.transaction_reference),
          status: row.status || 'paid',
          processedByUserId: row.processed_by_user_id ? toNumber(row.processed_by_user_id) : null,
          notes: row.notes ?? null,
          createdAt: toDate(row.created_at),
          updatedAt: toDate(row.updated_at),
        }),
      }),
    )

    report.push(
      await migrateTable({
        mysqlPool,
        tableName: 'invoices',
        sql: 'SELECT * FROM invoices',
        model: Invoice,
        sequenceName: 'invoices',
        mapRow: (row) => ({
          id: toNumber(row.id),
          invoiceNumber: row.invoice_number,
          bookingId: toNumber(row.booking_id),
          guestId: toNumber(row.guest_id),
          issuedDate: toDate(row.issued_date),
          dueDate: toDate(row.due_date),
          subtotal: toNumber(row.subtotal, 0),
          taxAmount: toNumber(row.tax_amount, 0),
          discountAmount: toNumber(row.discount_amount, 0),
          totalAmount: toNumber(row.total_amount, 0),
          balanceDue: toNumber(row.balance_due, 0),
          status: row.status || 'issued',
          notes: row.notes ?? null,
          createdAt: toDate(row.created_at),
          updatedAt: toDate(row.updated_at),
        }),
      }),
    )

    console.log('\nMigration completed successfully.\n')
    for (const item of report) {
      console.log(
        `${item.tableName.padEnd(18)} MySQL: ${String(item.mysqlRows).padStart(6)} | Mongo: ${String(item.mongoRows).padStart(6)}`,
      )
    }
  } finally {
    await mysqlPool.end()
    await mongoose.disconnect()
  }
}

runMigration().catch((error) => {
  console.error('\nMigration failed:')
  console.error(error.message)
  process.exitCode = 1
})
