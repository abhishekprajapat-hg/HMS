const express = require('express')
const { body, param, query } = require('express-validator')
const roomController = require('../controllers/roomController')
const authMiddleware = require('../middlewares/authMiddleware')
const roleMiddleware = require('../middlewares/roleMiddleware')
const { ROOM_STATUSES } = require('../services/roomService')

const router = express.Router()

router.use(authMiddleware)

const MAX_ROOM_PHOTO_DATA_URL_LENGTH = 7_500_000

const roomIdValidation = param('roomId')
  .isInt({ min: 1 })
  .withMessage('Room id must be a positive integer.')

const createRoomValidation = [
  body('roomTypeId')
    .isInt({ min: 1 })
    .withMessage('Room type id must be a positive integer.'),
  body('roomNumber')
    .trim()
    .notEmpty()
    .withMessage('Room number is required.')
    .isLength({ min: 1, max: 20 })
    .withMessage('Room number must be 1 to 20 characters.'),
  body('floorNo')
    .optional({ values: 'null' })
    .isInt()
    .withMessage('Floor must be an integer.'),
  body('capacity')
    .optional()
    .isInt({ min: 1, max: 20 })
    .withMessage('Capacity must be between 1 and 20.'),
  body('imageUrl')
    .optional({ values: 'falsy' })
    .trim()
    .isLength({ max: MAX_ROOM_PHOTO_DATA_URL_LENGTH })
    .withMessage('Photo cannot exceed 5 MB.'),
  body('status')
    .optional({ values: 'falsy' })
    .trim()
    .isIn(ROOM_STATUSES)
    .withMessage(`Status must be one of: ${ROOM_STATUSES.join(', ')}.`),
  body('notes')
    .optional({ values: 'falsy' })
    .trim()
    .isLength({ max: 255 })
    .withMessage('Notes cannot exceed 255 characters.'),
]

const updateRoomValidation = [
  body('roomTypeId')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Room type id must be a positive integer.'),
  body('roomNumber')
    .optional()
    .trim()
    .isLength({ min: 1, max: 20 })
    .withMessage('Room number must be 1 to 20 characters.'),
  body('floorNo')
    .optional({ values: 'null' })
    .isInt()
    .withMessage('Floor must be an integer.'),
  body('capacity')
    .optional()
    .isInt({ min: 1, max: 20 })
    .withMessage('Capacity must be between 1 and 20.'),
  body('imageUrl')
    .optional({ values: 'falsy' })
    .trim()
    .isLength({ max: MAX_ROOM_PHOTO_DATA_URL_LENGTH })
    .withMessage('Photo cannot exceed 5 MB.'),
  body('status')
    .optional({ values: 'falsy' })
    .trim()
    .isIn(ROOM_STATUSES)
    .withMessage(`Status must be one of: ${ROOM_STATUSES.join(', ')}.`),
  body('notes')
    .optional({ values: 'falsy' })
    .trim()
    .isLength({ max: 255 })
    .withMessage('Notes cannot exceed 255 characters.'),
]

const listRoomsValidation = [
  query('page')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Page must be a positive integer.'),
  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage('Limit must be between 1 and 100.'),
  query('roomTypeId')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Room type filter must be a positive integer.'),
  query('floorNo')
    .optional()
    .isInt()
    .withMessage('Floor filter must be an integer.'),
  query('status')
    .optional({ values: 'falsy' })
    .trim()
    .isIn(ROOM_STATUSES)
    .withMessage(`Status filter must be one of: ${ROOM_STATUSES.join(', ')}.`),
]

router.get(
  '/',
  roleMiddleware(['admin', 'manager', 'receptionist', 'housekeeping']),
  listRoomsValidation,
  roomController.getRooms,
)

router.get(
  '/:roomId',
  roleMiddleware(['admin', 'manager', 'receptionist', 'housekeeping']),
  [roomIdValidation],
  roomController.getRoom,
)

router.post(
  '/',
  roleMiddleware(['admin', 'manager', 'receptionist']),
  createRoomValidation,
  roomController.createRoom,
)

router.put(
  '/:roomId',
  roleMiddleware(['admin', 'manager', 'receptionist']),
  [roomIdValidation, ...updateRoomValidation],
  roomController.updateRoom,
)

router.patch(
  '/:roomId/status',
  roleMiddleware(['admin', 'manager', 'receptionist', 'housekeeping']),
  [
    roomIdValidation,
    body('status')
      .trim()
      .isIn(ROOM_STATUSES)
      .withMessage(`Status must be one of: ${ROOM_STATUSES.join(', ')}.`),
  ],
  roomController.updateRoomStatus,
)

router.delete(
  '/:roomId',
  roleMiddleware(['admin', 'manager', 'receptionist']),
  [roomIdValidation],
  roomController.deleteRoom,
)

module.exports = router
