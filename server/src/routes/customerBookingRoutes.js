const express = require('express')
const { body, param, query } = require('express-validator')
const customerBookingController = require('../controllers/customerBookingController')
const authMiddleware = require('../middlewares/authMiddleware')
const roleMiddleware = require('../middlewares/roleMiddleware')

const router = express.Router()

router.use(authMiddleware)
router.use(roleMiddleware(['customer']))

router.get(
  '/',
  [
    query('page')
      .optional({ values: 'falsy' })
      .isInt({ min: 1 })
      .withMessage('Page must be a positive integer.'),
    query('limit')
      .optional({ values: 'falsy' })
      .isInt({ min: 1, max: 100 })
      .withMessage('Limit must be between 1 and 100.'),
    query('bookingStatus')
      .optional({ values: 'falsy' })
      .isIn(['pending', 'confirmed', 'checked_in', 'checked_out', 'cancelled'])
      .withMessage('Invalid bookingStatus value.'),
  ],
  customerBookingController.getCustomerBookings,
)

router.get(
  '/:bookingId',
  [
    param('bookingId')
      .isInt({ min: 1 })
      .withMessage('Booking id must be a positive integer.'),
  ],
  customerBookingController.getCustomerBookingById,
)

router.patch(
  '/:bookingId/cancel',
  [
    param('bookingId')
      .isInt({ min: 1 })
      .withMessage('Booking id must be a positive integer.'),
  ],
  customerBookingController.cancelCustomerBooking,
)

router.post(
  '/',
  [
    body('room_id')
      .isInt({ min: 1 })
      .withMessage('room_id must be a positive integer.'),
    body('check_in_date')
      .isISO8601()
      .withMessage('check_in_date must be a valid ISO date (YYYY-MM-DD).'),
    body('check_out_date')
      .isISO8601()
      .withMessage('check_out_date must be a valid ISO date (YYYY-MM-DD).'),
    body('adults')
      .optional({ values: 'falsy' })
      .isInt({ min: 1, max: 20 })
      .withMessage('adults must be between 1 and 20.'),
    body('children')
      .optional({ values: 'falsy' })
      .isInt({ min: 0, max: 20 })
      .withMessage('children must be between 0 and 20.'),
    body('special_requests')
      .optional({ values: 'falsy' })
      .trim()
      .isLength({ max: 1000 })
      .withMessage('special_requests cannot exceed 1000 characters.'),
    body('coupon_code')
      .optional({ values: 'falsy' })
      .trim()
      .isLength({ max: 40 })
      .withMessage('coupon_code cannot exceed 40 characters.'),
    body('payment_mode')
      .optional({ values: 'falsy' })
      .trim()
      .isIn(['pay_at_hotel', 'upi', 'card', 'net_banking'])
      .withMessage('Invalid payment mode.'),
  ],
  customerBookingController.createCustomerBooking,
)

module.exports = router
