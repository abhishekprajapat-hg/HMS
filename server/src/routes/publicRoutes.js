const express = require('express')
const { param, query } = require('express-validator')
const publicBookingController = require('../controllers/publicBookingController')

const router = express.Router()

router.get(
  '/rooms',
  [
    query('page')
      .optional({ values: 'falsy' })
      .isInt({ min: 1 })
      .withMessage('Page must be a positive integer.'),
    query('limit')
      .optional({ values: 'falsy' })
      .isInt({ min: 1, max: 60 })
      .withMessage('Limit must be between 1 and 60.'),
    query('roomTypeId')
      .optional({ values: 'falsy' })
      .isInt({ min: 1 })
      .withMessage('roomTypeId must be a positive integer.'),
    query('guests')
      .optional({ values: 'falsy' })
      .isInt({ min: 1, max: 20 })
      .withMessage('guests must be between 1 and 20.'),
    query('checkInDate')
      .optional({ values: 'falsy' })
      .isISO8601()
      .withMessage('checkInDate must be a valid ISO date (YYYY-MM-DD).'),
    query('checkOutDate')
      .optional({ values: 'falsy' })
      .isISO8601()
      .withMessage('checkOutDate must be a valid ISO date (YYYY-MM-DD).'),
    query('availableOnly')
      .optional({ values: 'falsy' })
      .isIn(['true', 'false', '1', '0', 'yes', 'no'])
      .withMessage('availableOnly must be true or false.'),
  ],
  publicBookingController.getPublicRooms,
)

router.get(
  '/rooms/:roomId',
  [
    param('roomId')
      .isInt({ min: 1 })
      .withMessage('Room id must be a positive integer.'),
    query('checkInDate')
      .optional({ values: 'falsy' })
      .isISO8601()
      .withMessage('checkInDate must be a valid ISO date (YYYY-MM-DD).'),
    query('checkOutDate')
      .optional({ values: 'falsy' })
      .isISO8601()
      .withMessage('checkOutDate must be a valid ISO date (YYYY-MM-DD).'),
  ],
  publicBookingController.getPublicRoomById,
)

module.exports = router
