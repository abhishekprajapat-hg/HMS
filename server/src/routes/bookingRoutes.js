const express = require('express')
const { body, param, query } = require('express-validator')
const bookingController = require('../controllers/bookingController')
const authMiddleware = require('../middlewares/authMiddleware')
const roleMiddleware = require('../middlewares/roleMiddleware')
const { BOOKING_STATUSES, PAYMENT_STATUSES } = require('../services/bookingService')

const router = express.Router()

router.use(authMiddleware)
router.use(roleMiddleware(['admin', 'manager', 'receptionist']))

const bookingIdValidation = param('bookingId')
  .isInt({ min: 1 })
  .withMessage('Booking id must be a positive integer.')

const bookingCreateValidation = [
  body('guest_id')
    .isInt({ min: 1 })
    .withMessage('guest_id must be a positive integer.'),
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
    .optional()
    .isInt({ min: 1, max: 20 })
    .withMessage('adults must be between 1 and 20.'),
  body('children')
    .optional()
    .isInt({ min: 0, max: 20 })
    .withMessage('children must be between 0 and 20.'),
  body('total_amount')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('total_amount must be a non-negative number.'),
  body('discount')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('discount must be a non-negative number.'),
  body('tax')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('tax must be a non-negative number.'),
  body('final_amount')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('final_amount must be a non-negative number.'),
  body('booking_status')
    .optional()
    .trim()
    .isIn(BOOKING_STATUSES)
    .withMessage(`booking_status must be one of: ${BOOKING_STATUSES.join(', ')}.`),
  body('payment_status')
    .optional()
    .trim()
    .isIn(PAYMENT_STATUSES)
    .withMessage(`payment_status must be one of: ${PAYMENT_STATUSES.join(', ')}.`),
  body('paid_amount')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('paid_amount must be a non-negative number.'),
]

const bookingUpdateValidation = [
  body('guest_id')
    .optional()
    .isInt({ min: 1 })
    .withMessage('guest_id must be a positive integer.'),
  body('room_id')
    .optional()
    .isInt({ min: 1 })
    .withMessage('room_id must be a positive integer.'),
  body('check_in_date')
    .optional()
    .isISO8601()
    .withMessage('check_in_date must be a valid ISO date (YYYY-MM-DD).'),
  body('check_out_date')
    .optional()
    .isISO8601()
    .withMessage('check_out_date must be a valid ISO date (YYYY-MM-DD).'),
  body('adults')
    .optional()
    .isInt({ min: 1, max: 20 })
    .withMessage('adults must be between 1 and 20.'),
  body('children')
    .optional()
    .isInt({ min: 0, max: 20 })
    .withMessage('children must be between 0 and 20.'),
  body('total_amount')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('total_amount must be a non-negative number.'),
  body('discount')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('discount must be a non-negative number.'),
  body('tax')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('tax must be a non-negative number.'),
  body('final_amount')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('final_amount must be a non-negative number.'),
  body('booking_status')
    .optional()
    .trim()
    .isIn(BOOKING_STATUSES)
    .withMessage(`booking_status must be one of: ${BOOKING_STATUSES.join(', ')}.`),
  body('payment_status')
    .optional()
    .trim()
    .isIn(PAYMENT_STATUSES)
    .withMessage(`payment_status must be one of: ${PAYMENT_STATUSES.join(', ')}.`),
  body('paid_amount')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('paid_amount must be a non-negative number.'),
]

const listBookingsValidation = [
  query('page')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Page must be a positive integer.'),
  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage('Limit must be between 1 and 100.'),
  query('roomId')
    .optional()
    .isInt({ min: 1 })
    .withMessage('roomId filter must be a positive integer.'),
  query('guestId')
    .optional()
    .isInt({ min: 1 })
    .withMessage('guestId filter must be a positive integer.'),
  query('bookingStatus')
    .optional()
    .trim()
    .isIn(BOOKING_STATUSES)
    .withMessage(`bookingStatus filter must be one of: ${BOOKING_STATUSES.join(', ')}.`),
  query('paymentStatus')
    .optional()
    .trim()
    .isIn(PAYMENT_STATUSES)
    .withMessage(`paymentStatus filter must be one of: ${PAYMENT_STATUSES.join(', ')}.`),
  query('dateFrom')
    .optional()
    .isISO8601()
    .withMessage('dateFrom must be a valid ISO date (YYYY-MM-DD).'),
  query('dateTo')
    .optional()
    .isISO8601()
    .withMessage('dateTo must be a valid ISO date (YYYY-MM-DD).'),
]

const availabilityValidation = [
  query('roomId')
    .isInt({ min: 1 })
    .withMessage('roomId is required and must be a positive integer.'),
  query('checkInDate')
    .isISO8601()
    .withMessage('checkInDate is required and must be a valid ISO date (YYYY-MM-DD).'),
  query('checkOutDate')
    .isISO8601()
    .withMessage('checkOutDate is required and must be a valid ISO date (YYYY-MM-DD).'),
  query('excludeBookingId')
    .optional()
    .isInt({ min: 1 })
    .withMessage('excludeBookingId must be a positive integer.'),
]

router.get('/', listBookingsValidation, bookingController.getBookings)
router.get('/availability', availabilityValidation, bookingController.checkRoomAvailability)
router.get('/:bookingId', [bookingIdValidation], bookingController.getBooking)
router.post('/', bookingCreateValidation, bookingController.createBooking)
router.put(
  '/:bookingId',
  [bookingIdValidation, ...bookingUpdateValidation],
  bookingController.updateBooking,
)
router.patch('/:bookingId/cancel', [bookingIdValidation], bookingController.cancelBooking)
router.patch('/:bookingId/check-in', [bookingIdValidation], bookingController.checkInGuest)
router.patch('/:bookingId/check-out', [bookingIdValidation], bookingController.checkOutGuest)

module.exports = router
