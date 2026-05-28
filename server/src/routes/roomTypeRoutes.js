const express = require('express')
const { body, param, query } = require('express-validator')
const roomTypeController = require('../controllers/roomTypeController')
const authMiddleware = require('../middlewares/authMiddleware')
const roleMiddleware = require('../middlewares/roleMiddleware')

const router = express.Router()

router.use(authMiddleware)

const roomTypeIdValidation = param('roomTypeId')
  .isInt({ min: 1 })
  .withMessage('Room type id must be a positive integer.')

const createRoomTypeValidation = [
  body('name')
    .trim()
    .notEmpty()
    .withMessage('Room type name is required.')
    .isLength({ min: 2, max: 80 })
    .withMessage('Room type name must be 2 to 80 characters.'),
  body('description')
    .optional({ values: 'falsy' })
    .trim()
    .isLength({ max: 255 })
    .withMessage('Description cannot exceed 255 characters.'),
  body('basePrice')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('Base price must be a non-negative number.'),
  body('maxOccupancy')
    .optional()
    .isInt({ min: 1, max: 20 })
    .withMessage('Max occupancy must be between 1 and 20.'),
]

const updateRoomTypeValidation = [
  body('name')
    .optional()
    .trim()
    .isLength({ min: 2, max: 80 })
    .withMessage('Room type name must be 2 to 80 characters.'),
  body('description')
    .optional({ values: 'falsy' })
    .trim()
    .isLength({ max: 255 })
    .withMessage('Description cannot exceed 255 characters.'),
  body('basePrice')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('Base price must be a non-negative number.'),
  body('maxOccupancy')
    .optional()
    .isInt({ min: 1, max: 20 })
    .withMessage('Max occupancy must be between 1 and 20.'),
]

router.get(
  '/',
  roleMiddleware(['admin', 'manager', 'receptionist', 'housekeeping']),
  [
    query('page')
      .optional()
      .isInt({ min: 1 })
      .withMessage('Page must be a positive integer.'),
    query('limit')
      .optional()
      .isInt({ min: 1, max: 100 })
      .withMessage('Limit must be between 1 and 100.'),
  ],
  roomTypeController.getRoomTypes,
)

router.get(
  '/:roomTypeId',
  roleMiddleware(['admin', 'manager', 'receptionist', 'housekeeping']),
  [roomTypeIdValidation],
  roomTypeController.getRoomType,
)
router.post(
  '/',
  roleMiddleware(['admin', 'manager', 'receptionist']),
  createRoomTypeValidation,
  roomTypeController.createRoomType,
)
router.put(
  '/:roomTypeId',
  roleMiddleware(['admin', 'manager']),
  [roomTypeIdValidation, ...updateRoomTypeValidation],
  roomTypeController.updateRoomType,
)
router.delete(
  '/:roomTypeId',
  roleMiddleware(['admin', 'manager']),
  [roomTypeIdValidation],
  roomTypeController.deleteRoomType,
)

module.exports = router
