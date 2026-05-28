const express = require('express')
const { body, param, query } = require('express-validator')
const maintenanceController = require('../controllers/maintenanceController')
const authMiddleware = require('../middlewares/authMiddleware')
const roleMiddleware = require('../middlewares/roleMiddleware')
const {
  MAINTENANCE_CATEGORIES,
  MAINTENANCE_PRIORITIES,
  MAINTENANCE_STATUSES,
} = require('../services/maintenanceService')

const router = express.Router()

router.use(authMiddleware)
router.use(roleMiddleware(['admin', 'manager', 'housekeeping', 'receptionist']))

const requestIdValidation = param('requestId')
  .isInt({ min: 1 })
  .withMessage('Request id must be a positive integer.')

const paginationValidation = [
  query('page')
    .optional()
    .isInt({ min: 1 })
    .withMessage('page must be a positive integer.'),
  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage('limit must be between 1 and 100.'),
]

router.get(
  '/',
  [
    ...paginationValidation,
    query('roomId')
      .optional()
      .isInt({ min: 1 })
      .withMessage('roomId must be a positive integer.'),
    query('assignedToUserId')
      .optional()
      .isInt({ min: 1 })
      .withMessage('assignedToUserId must be a positive integer.'),
    query('status')
      .optional()
      .trim()
      .isIn(MAINTENANCE_STATUSES)
      .withMessage(`status must be one of: ${MAINTENANCE_STATUSES.join(', ')}.`),
    query('priority')
      .optional()
      .trim()
      .isIn(MAINTENANCE_PRIORITIES)
      .withMessage(`priority must be one of: ${MAINTENANCE_PRIORITIES.join(', ')}.`),
  ],
  maintenanceController.getMaintenanceRequests,
)
router.get('/staff-options', maintenanceController.getMaintenanceStaffOptions)
router.post(
  '/',
  [
    body('room_id')
      .isInt({ min: 1 })
      .withMessage('room_id must be a positive integer.'),
    body('issue_category')
      .optional()
      .trim()
      .isIn(MAINTENANCE_CATEGORIES)
      .withMessage(`issue_category must be one of: ${MAINTENANCE_CATEGORIES.join(', ')}.`),
    body('description')
      .trim()
      .notEmpty()
      .withMessage('description is required.')
      .isLength({ min: 5, max: 2000 })
      .withMessage('description must be between 5 and 2000 characters.'),
    body('priority')
      .optional()
      .trim()
      .isIn(MAINTENANCE_PRIORITIES)
      .withMessage(`priority must be one of: ${MAINTENANCE_PRIORITIES.join(', ')}.`),
    body('status')
      .optional()
      .trim()
      .isIn(MAINTENANCE_STATUSES)
      .withMessage(`status must be one of: ${MAINTENANCE_STATUSES.join(', ')}.`),
    body('assigned_to_user_id')
      .optional({ values: 'falsy' })
      .isInt({ min: 1 })
      .withMessage('assigned_to_user_id must be a positive integer.'),
  ],
  maintenanceController.createMaintenanceRequest,
)
router.patch(
  '/:requestId/status',
  [
    requestIdValidation,
    body('status')
      .optional()
      .trim()
      .isIn(MAINTENANCE_STATUSES)
      .withMessage(`status must be one of: ${MAINTENANCE_STATUSES.join(', ')}.`),
    body('assigned_to_user_id')
      .optional({ values: 'falsy' })
      .isInt({ min: 1 })
      .withMessage('assigned_to_user_id must be a positive integer.'),
  ],
  maintenanceController.updateMaintenanceStatus,
)

module.exports = router
