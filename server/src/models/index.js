const mongoose = require('mongoose')

const { Schema } = mongoose

const counterSchema = new Schema(
  {
    _id: { type: String, required: true },
    seq: { type: Number, default: 0 },
  },
  { versionKey: false },
)

const roleSchema = new Schema(
  {
    id: { type: Number, required: true, unique: true, index: true },
    name: { type: String, required: true, unique: true, trim: true, lowercase: true },
    description: { type: String, default: null },
  },
  { timestamps: true },
)

const userSchema = new Schema(
  {
    id: { type: Number, required: true, unique: true, index: true },
    roleId: { type: Number, required: true, index: true },
    fullName: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, trim: true, lowercase: true },
    phone: { type: String, default: null, trim: true, unique: true, sparse: true },
    passwordHash: { type: String, required: true },
    status: {
      type: String,
      enum: ['active', 'inactive', 'suspended'],
      default: 'active',
    },
    lastLoginAt: { type: Date, default: null },
  },
  { timestamps: true },
)

const guestSchema = new Schema(
  {
    id: { type: Number, required: true, unique: true, index: true },
    firstName: { type: String, required: true, trim: true },
    lastName: { type: String, required: true, trim: true },
    email: { type: String, default: null, trim: true, lowercase: true, unique: true, sparse: true },
    phone: { type: String, default: null, trim: true, unique: true, sparse: true },
    dateOfBirth: { type: Date, default: null },
    gender: {
      type: String,
      enum: ['male', 'female', 'other', 'prefer_not_to_say'],
      default: null,
    },
    nationality: { type: String, default: null },
    idDocumentType: { type: String, default: null },
    idDocumentNumber: { type: String, default: null, unique: true, sparse: true },
    addressLine1: { type: String, default: null },
    addressLine2: { type: String, default: null },
    city: { type: String, default: null },
    state: { type: String, default: null },
    country: { type: String, default: null },
    postalCode: { type: String, default: null },
    status: {
      type: String,
      enum: ['active', 'inactive', 'blacklisted'],
      default: 'active',
    },
    isVip: { type: Boolean, default: false },
    vipSince: { type: Date, default: null },
  },
  { timestamps: true },
)

const guestPreferenceSchema = new Schema(
  {
    id: { type: Number, required: true, unique: true, index: true },
    guestId: { type: Number, required: true, index: true },
    preferenceKey: { type: String, required: true, trim: true },
    preferenceValue: { type: String, required: true },
    createdByUserId: { type: Number, default: null },
  },
  { timestamps: true },
)
guestPreferenceSchema.index({ guestId: 1, preferenceKey: 1 }, { unique: true })

const guestNoteSchema = new Schema(
  {
    id: { type: Number, required: true, unique: true, index: true },
    guestId: { type: Number, required: true, index: true },
    staffUserId: { type: Number, default: null },
    note: { type: String, required: true },
  },
  { timestamps: true },
)

const roomTypeSchema = new Schema(
  {
    id: { type: Number, required: true, unique: true, index: true },
    name: { type: String, required: true, unique: true, trim: true },
    description: { type: String, default: null },
    basePrice: { type: Number, default: 0 },
    maxOccupancy: { type: Number, default: 2 },
  },
  { timestamps: true },
)

const roomSchema = new Schema(
  {
    id: { type: Number, required: true, unique: true, index: true },
    roomTypeId: { type: Number, required: true, index: true },
    roomNumber: { type: String, required: true, unique: true, trim: true },
    floorNo: { type: Number, default: null },
    capacity: { type: Number, default: 2 },
    imageUrl: { type: String, default: null, trim: true },
    status: {
      type: String,
      enum: ['available', 'booked', 'occupied', 'cleaning', 'maintenance'],
      default: 'available',
    },
    notes: { type: String, default: null },
  },
  { timestamps: true },
)

const bookingSchema = new Schema(
  {
    id: { type: Number, required: true, unique: true, index: true },
    bookingCode: { type: String, required: true, unique: true, trim: true },
    guestId: { type: Number, required: true, index: true },
    roomId: { type: Number, required: true, index: true },
    checkInDate: { type: Date, required: true },
    checkOutDate: { type: Date, required: true },
    checkInAt: { type: Date, default: null },
    checkOutAt: { type: Date, default: null },
    adults: { type: Number, default: 1 },
    children: { type: Number, default: 0 },
    status: {
      type: String,
      enum: ['pending', 'confirmed', 'checked_in', 'checked_out', 'cancelled'],
      default: 'pending',
    },
    bookingSource: {
      type: String,
      enum: ['walk_in', 'website', 'ota', 'phone', 'corporate'],
      default: 'walk_in',
    },
    totalAmount: { type: Number, default: 0 },
    discountAmount: { type: Number, default: 0 },
    taxAmount: { type: Number, default: 0 },
    finalAmount: { type: Number, default: 0 },
    paymentStatus: {
      type: String,
      enum: ['pending', 'partial', 'paid', 'refunded'],
      default: 'pending',
    },
    paidAmount: { type: Number, default: 0 },
    specialRequests: { type: String, default: null },
    createdByUserId: { type: Number, default: null },
  },
  { timestamps: true },
)

const paymentSchema = new Schema(
  {
    id: { type: Number, required: true, unique: true, index: true },
    bookingId: { type: Number, required: true, index: true },
    guestId: { type: Number, default: null, index: true },
    amount: { type: Number, required: true, default: 0 },
    paymentMethod: {
      type: String,
      enum: ['cash', 'card', 'upi', 'bank_transfer', 'wallet', 'other'],
      default: 'cash',
    },
    paymentDate: { type: Date, default: Date.now },
    transactionReference: { type: String, default: null, unique: true, sparse: true },
    status: {
      type: String,
      enum: ['pending', 'paid', 'failed', 'refunded', 'partially_refunded'],
      default: 'paid',
    },
    processedByUserId: { type: Number, default: null },
    notes: { type: String, default: null },
  },
  { timestamps: true },
)

const invoiceSchema = new Schema(
  {
    id: { type: Number, required: true, unique: true, index: true },
    invoiceNumber: { type: String, required: true, unique: true, trim: true },
    bookingId: { type: Number, required: true, index: true },
    guestId: { type: Number, required: true, index: true },
    issuedDate: { type: Date, required: true },
    dueDate: { type: Date, required: true },
    subtotal: { type: Number, default: 0 },
    taxAmount: { type: Number, default: 0 },
    discountAmount: { type: Number, default: 0 },
    totalAmount: { type: Number, default: 0 },
    balanceDue: { type: Number, default: 0 },
    status: {
      type: String,
      enum: ['draft', 'issued', 'paid', 'overdue', 'cancelled'],
      default: 'issued',
    },
    notes: { type: String, default: null },
  },
  { timestamps: true },
)

const housekeepingTaskSchema = new Schema(
  {
    id: { type: Number, required: true, unique: true, index: true },
    roomId: { type: Number, required: true, index: true },
    bookingId: { type: Number, default: null, index: true },
    taskType: {
      type: String,
      enum: ['cleaning', 'laundry', 'turndown', 'inspection', 'deep_cleaning'],
      default: 'cleaning',
    },
    priority: {
      type: String,
      enum: ['low', 'medium', 'high', 'urgent'],
      default: 'medium',
    },
    status: {
      type: String,
      enum: ['pending', 'in_progress', 'completed', 'cancelled'],
      default: 'pending',
    },
    scheduledFor: { type: Date, default: null },
    completedAt: { type: Date, default: null },
    assignedToUserId: { type: Number, default: null, index: true },
    notes: { type: String, default: null },
    createdByUserId: { type: Number, default: null },
  },
  { timestamps: true },
)

const maintenanceRequestSchema = new Schema(
  {
    id: { type: Number, required: true, unique: true, index: true },
    roomId: { type: Number, required: true, index: true },
    reportedByUserId: { type: Number, default: null, index: true },
    issueCategory: {
      type: String,
      enum: ['electrical', 'plumbing', 'hvac', 'furniture', 'appliance', 'other'],
      default: 'other',
    },
    description: { type: String, required: true },
    priority: {
      type: String,
      enum: ['low', 'medium', 'high', 'critical'],
      default: 'medium',
    },
    status: {
      type: String,
      enum: ['open', 'in_progress', 'resolved', 'closed'],
      default: 'open',
    },
    reportedAt: { type: Date, default: Date.now },
    resolvedAt: { type: Date, default: null },
    assignedToUserId: { type: Number, default: null, index: true },
  },
  { timestamps: true },
)

const Counter = mongoose.models.Counter || mongoose.model('Counter', counterSchema)
const Role = mongoose.models.Role || mongoose.model('Role', roleSchema)
const User = mongoose.models.User || mongoose.model('User', userSchema)
const Guest = mongoose.models.Guest || mongoose.model('Guest', guestSchema)
const GuestPreference =
  mongoose.models.GuestPreference || mongoose.model('GuestPreference', guestPreferenceSchema)
const GuestNote = mongoose.models.GuestNote || mongoose.model('GuestNote', guestNoteSchema)
const RoomType = mongoose.models.RoomType || mongoose.model('RoomType', roomTypeSchema)
const Room = mongoose.models.Room || mongoose.model('Room', roomSchema)
const Booking = mongoose.models.Booking || mongoose.model('Booking', bookingSchema)
const Payment = mongoose.models.Payment || mongoose.model('Payment', paymentSchema)
const Invoice = mongoose.models.Invoice || mongoose.model('Invoice', invoiceSchema)
const HousekeepingTask =
  mongoose.models.HousekeepingTask || mongoose.model('HousekeepingTask', housekeepingTaskSchema)
const MaintenanceRequest =
  mongoose.models.MaintenanceRequest ||
  mongoose.model('MaintenanceRequest', maintenanceRequestSchema)

const sequenceModels = {
  roles: Role,
  users: User,
  guests: Guest,
  guest_preferences: GuestPreference,
  guest_notes: GuestNote,
  room_types: RoomType,
  rooms: Room,
  bookings: Booking,
  payments: Payment,
  invoices: Invoice,
  housekeeping_tasks: HousekeepingTask,
  maintenance_requests: MaintenanceRequest,
}

async function ensureSequenceInitialized(sequenceName) {
  const existingCounter = await Counter.findById(sequenceName).select('_id seq').lean()
  if (existingCounter) {
    return
  }

  const SequenceModel = sequenceModels[sequenceName]
  let seedValue = 0

  if (SequenceModel) {
    const highestIdRecord = await SequenceModel.findOne({}).sort({ id: -1 }).select('id').lean()
    seedValue = highestIdRecord?.id || 0
  }

  try {
    await Counter.create({ _id: sequenceName, seq: seedValue })
  } catch (error) {
    if (error?.code !== 11000) {
      throw error
    }
  }
}

async function getNextSequence(sequenceName) {
  await ensureSequenceInitialized(sequenceName)

  const counter = await Counter.findByIdAndUpdate(
    sequenceName,
    { $inc: { seq: 1 } },
    { upsert: true, new: true, setDefaultsOnInsert: true },
  )
  return counter.seq
}

module.exports = {
  Counter,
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
  HousekeepingTask,
  MaintenanceRequest,
  getNextSequence,
}
