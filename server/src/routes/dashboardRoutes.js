const express = require('express')
const { getDashboardDataForRole } = require('../controllers/dashboardController')
const {
  getAdminDashboardOverview,
  getAdminDashboardSummary,
  getAdminRecentBookings,
  getAdminCharts,
} = require('../controllers/adminDashboardController')
const authMiddleware = require('../middlewares/authMiddleware')
const roleMiddleware = require('../middlewares/roleMiddleware')

const router = express.Router()

router.use(authMiddleware)

router.get('/admin', roleMiddleware(['admin']), getAdminDashboardOverview)
router.get('/admin/summary', roleMiddleware(['admin']), getAdminDashboardSummary)
router.get('/admin/recent-bookings', roleMiddleware(['admin']), getAdminRecentBookings)
router.get('/admin/charts', roleMiddleware(['admin']), getAdminCharts)

router.get(
  '/manager',
  roleMiddleware(['manager']),
  getDashboardDataForRole('Manager'),
)

router.get(
  '/receptionist',
  roleMiddleware(['receptionist']),
  getDashboardDataForRole('Receptionist'),
)

router.get(
  '/housekeeping',
  roleMiddleware(['housekeeping']),
  getDashboardDataForRole('Housekeeping'),
)

router.get(
  '/customer',
  roleMiddleware(['customer']),
  getDashboardDataForRole('Customer'),
)

module.exports = router
