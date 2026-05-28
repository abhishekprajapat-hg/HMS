const cors = require('cors')
const express = require('express')
const env = require('./config/env')
const authRoutes = require('./routes/authRoutes')
const backupRoutes = require('./routes/backupRoutes')
const bookingRoutes = require('./routes/bookingRoutes')
const customerBookingRoutes = require('./routes/customerBookingRoutes')
const dashboardRoutes = require('./routes/dashboardRoutes')
const guestRoutes = require('./routes/guestRoutes')
const housekeepingRoutes = require('./routes/housekeepingRoutes')
const invoiceRoutes = require('./routes/invoiceRoutes')
const maintenanceRoutes = require('./routes/maintenanceRoutes')
const paymentRoutes = require('./routes/paymentRoutes')
const publicRoutes = require('./routes/publicRoutes')
const roomRoutes = require('./routes/roomRoutes')
const roomTypeRoutes = require('./routes/roomTypeRoutes')
const healthRoutes = require('./routes/healthRoutes')

const app = express()

app.use(
  cors({
    origin: env.clientUrls,
  }),
)
app.use(express.json({ limit: '10mb' }))
app.use(express.urlencoded({ extended: true, limit: '10mb' }))

app.get('/', (req, res) => {
  res.json({
    status: 'ok',
    message: 'Hotel CRM server running.',
  })
})

app.use('/api/health', healthRoutes)
app.use('/api/auth', authRoutes)
app.use('/api/backups', backupRoutes)
app.use('/api/bookings', bookingRoutes)
app.use('/api/customer/bookings', customerBookingRoutes)
app.use('/api/dashboard', dashboardRoutes)
app.use('/api/guests', guestRoutes)
app.use('/api/housekeeping', housekeepingRoutes)
app.use('/api/invoices', invoiceRoutes)
app.use('/api/maintenance', maintenanceRoutes)
app.use('/api/payments', paymentRoutes)
app.use('/api/public', publicRoutes)
app.use('/api/rooms', roomRoutes)
app.use('/api/room-types', roomTypeRoutes)

app.use((req, res) => {
  res.status(404).json({
    status: 'error',
    message: 'Route not found.',
  })
})

app.use((error, req, res, next) => {
  res.status(error.statusCode || 500).json({
    status: 'error',
    message: error.message || 'Internal server error.',
  })
})

module.exports = app
