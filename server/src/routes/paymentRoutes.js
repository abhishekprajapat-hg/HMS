const express = require('express')
const { body, param } = require('express-validator')
const paymentController = require('../controllers/paymentController')
const authMiddleware = require('../middlewares/authMiddleware')
const roleMiddleware = require('../middlewares/roleMiddleware')
const { PAYMENT_METHODS } = require('../services/paymentService')

const router = express.Router()

router.use(authMiddleware)
router.use(roleMiddleware(['admin', 'manager', 'receptionist']))

const bookingIdValidation = param('bookingId')
  .isInt({ min: 1 })
  .withMessage('Booking id must be a positive integer.')

const paymentCreateValidation = [
  body('booking_id')
    .isInt({ min: 1 })
    .withMessage('booking_id must be a positive integer.'),
  body('amount')
    .isFloat({ min: 0.01 })
    .withMessage('amount must be greater than zero.'),
  body('payment_method')
    .trim()
    .toLowerCase()
    .isIn(PAYMENT_METHODS)
    .withMessage(`payment_method must be one of: ${PAYMENT_METHODS.join(', ')}.`),
  body('payment_date')
    .optional()
    .custom((value) => !Number.isNaN(new Date(value).getTime()))
    .withMessage('payment_date must be a valid date-time value.'),
  body('transaction_reference')
    .optional({ values: 'falsy' })
    .trim()
    .isLength({ min: 3, max: 100 })
    .withMessage('transaction_reference must be between 3 and 100 characters.'),
  body('notes')
    .optional({ values: 'falsy' })
    .trim()
    .isLength({ max: 255 })
    .withMessage('notes cannot exceed 255 characters.'),
]

router.post('/', paymentCreateValidation, paymentController.addPayment)
router.get(
  '/booking/:bookingId',
  [bookingIdValidation],
  paymentController.getPaymentHistoryByBookingId,
)

module.exports = router
