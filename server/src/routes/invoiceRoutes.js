const express = require('express')
const { param } = require('express-validator')
const invoiceController = require('../controllers/invoiceController')
const authMiddleware = require('../middlewares/authMiddleware')
const roleMiddleware = require('../middlewares/roleMiddleware')

const router = express.Router()

router.use(authMiddleware)
router.use(roleMiddleware(['admin', 'manager', 'receptionist']))

const bookingIdValidation = param('bookingId')
  .isInt({ min: 1 })
  .withMessage('Booking id must be a positive integer.')

router.get('/booking/:bookingId', [bookingIdValidation], invoiceController.getInvoiceForBooking)

module.exports = router
