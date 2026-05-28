const express = require('express')
const { body, param, query } = require('express-validator')
const housekeepingController = require('../controllers/housekeepingController')
const authMiddleware = require('../middlewares/authMiddleware')
const roleMiddleware = require('../middlewares/roleMiddleware')
const {
  HOUSEKEEPING_PRIORITIES,
  HOUSEKEEPING_STATUSES,
  HOUSEKEEPING_TASK_TYPES,
} = require('../services/housekeepingService')

const router = express.Router()

router.use(authMiddleware)
router.use(roleMiddleware(['admin', 'manager', 'housekeeping', 'receptionist']))

const taskIdValidation = param('taskId')
  .isInt({ min: 1 })
  .withMessage('Task id must be a positive integer.')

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

router.get('/dashboard', housekeepingController.getHousekeepingDashboard)
router.get(
  '/tasks',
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
      .isIn(HOUSEKEEPING_STATUSES)
      .withMessage(`status must be one of: ${HOUSEKEEPING_STATUSES.join(', ')}.`),
    query('taskType')
      .optional()
      .trim()
      .isIn(HOUSEKEEPING_TASK_TYPES)
      .withMessage(`taskType must be one of: ${HOUSEKEEPING_TASK_TYPES.join(', ')}.`),
  ],
  housekeepingController.getHousekeepingTasks,
)
router.get('/staff-options', housekeepingController.getHousekeepingStaffOptions)
router.post(
  '/tasks',
  [
    body('room_id')
      .isInt({ min: 1 })
      .withMessage('room_id must be a positive integer.'),
    body('booking_id')
      .optional({ values: 'falsy' })
      .isInt({ min: 1 })
      .withMessage('booking_id must be a positive integer.'),
    body('task_type')
      .trim()
      .isIn(HOUSEKEEPING_TASK_TYPES)
      .withMessage(`task_type must be one of: ${HOUSEKEEPING_TASK_TYPES.join(', ')}.`),
    body('priority')
      .optional()
      .trim()
      .isIn(HOUSEKEEPING_PRIORITIES)
      .withMessage(`priority must be one of: ${HOUSEKEEPING_PRIORITIES.join(', ')}.`),
    body('status')
      .optional()
      .trim()
      .isIn(HOUSEKEEPING_STATUSES)
      .withMessage(`status must be one of: ${HOUSEKEEPING_STATUSES.join(', ')}.`),
    body('scheduled_for')
      .optional({ values: 'falsy' })
      .custom((value) => !Number.isNaN(new Date(value).getTime()))
      .withMessage('scheduled_for must be a valid date-time.'),
    body('assigned_to_user_id')
      .optional({ values: 'falsy' })
      .isInt({ min: 1 })
      .withMessage('assigned_to_user_id must be a positive integer.'),
    body('notes')
      .optional({ values: 'falsy' })
      .trim()
      .isLength({ max: 255 })
      .withMessage('notes cannot exceed 255 characters.'),
  ],
  housekeepingController.createHousekeepingTask,
)
router.patch(
  '/tasks/:taskId/assign',
  [
    taskIdValidation,
    body('assigned_to_user_id')
      .optional({ values: 'falsy' })
      .isInt({ min: 1 })
      .withMessage('assigned_to_user_id must be a positive integer.'),
  ],
  housekeepingController.assignHousekeepingTask,
)
router.patch(
  '/tasks/:taskId/status',
  [
    taskIdValidation,
    body('status')
      .trim()
      .isIn(HOUSEKEEPING_STATUSES)
      .withMessage(`status must be one of: ${HOUSEKEEPING_STATUSES.join(', ')}.`),
  ],
  housekeepingController.updateHousekeepingTaskStatus,
)

module.exports = router
