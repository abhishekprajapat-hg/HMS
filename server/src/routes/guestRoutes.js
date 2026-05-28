const express = require('express')
const { body, param, query } = require('express-validator')
const guestController = require('../controllers/guestController')
const authMiddleware = require('../middlewares/authMiddleware')
const roleMiddleware = require('../middlewares/roleMiddleware')

const router = express.Router()

router.use(authMiddleware)
router.use(roleMiddleware(['admin', 'manager', 'receptionist']))

const guestIdValidation = param('guestId')
  .isInt({ min: 1 })
  .withMessage('Guest id must be a positive integer.')

const guestPayloadValidation = [
  body('firstName')
    .trim()
    .notEmpty()
    .withMessage('First name is required.')
    .isLength({ min: 2, max: 100 })
    .withMessage('First name must be 2 to 100 characters.'),
  body('lastName')
    .trim()
    .notEmpty()
    .withMessage('Last name is required.')
    .isLength({ min: 1, max: 100 })
    .withMessage('Last name must be 1 to 100 characters.'),
  body('email')
    .optional({ values: 'falsy' })
    .trim()
    .isEmail()
    .withMessage('Invalid email format.'),
  body('phone')
    .optional({ values: 'falsy' })
    .trim()
    .isLength({ min: 8, max: 30 })
    .withMessage('Phone must be 8 to 30 characters.'),
  body('status')
    .optional({ values: 'falsy' })
    .trim()
    .isIn(['active', 'inactive', 'blacklisted'])
    .withMessage('Status must be active, inactive, or blacklisted.'),
  body('isVip')
    .optional({ values: 'falsy' })
    .isBoolean()
    .withMessage('isVip must be true or false.'),
]

const guestUpdateValidation = [
  body('firstName')
    .optional({ values: 'falsy' })
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('First name must be 2 to 100 characters.'),
  body('lastName')
    .optional({ values: 'falsy' })
    .trim()
    .isLength({ min: 1, max: 100 })
    .withMessage('Last name must be 1 to 100 characters.'),
  body('email')
    .optional({ values: 'falsy' })
    .trim()
    .isEmail()
    .withMessage('Invalid email format.'),
  body('phone')
    .optional({ values: 'falsy' })
    .trim()
    .isLength({ min: 8, max: 30 })
    .withMessage('Phone must be 8 to 30 characters.'),
  body('status')
    .optional({ values: 'falsy' })
    .trim()
    .isIn(['active', 'inactive', 'blacklisted'])
    .withMessage('Status must be active, inactive, or blacklisted.'),
  body('isVip')
    .optional({ values: 'falsy' })
    .isBoolean()
    .withMessage('isVip must be true or false.'),
]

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
    query('status')
      .optional({ values: 'falsy' })
      .trim()
      .isIn(['active', 'inactive', 'blacklisted'])
      .withMessage('Invalid status filter.'),
    query('vip')
      .optional({ values: 'falsy' })
      .isIn(['true', 'false', '1', '0'])
      .withMessage('VIP filter must be true or false.'),
  ],
  guestController.getGuests,
)

router.post('/', guestPayloadValidation, guestController.createGuest)
router.get('/:guestId', [guestIdValidation], guestController.getGuestProfile)
router.put('/:guestId', [guestIdValidation, ...guestUpdateValidation], guestController.updateGuest)
router.delete('/:guestId', [guestIdValidation], guestController.deactivateGuest)
router.get('/:guestId/bookings', [guestIdValidation], guestController.getGuestBookingHistory)
router.get('/:guestId/preferences', [guestIdValidation], guestController.getGuestPreferences)
router.post(
  '/:guestId/preferences',
  [
    guestIdValidation,
    body('preferenceKey')
      .trim()
      .notEmpty()
      .withMessage('Preference key is required.')
      .isLength({ min: 2, max: 120 })
      .withMessage('Preference key must be 2 to 120 characters.'),
    body('preferenceValue')
      .trim()
      .notEmpty()
      .withMessage('Preference value is required.')
      .isLength({ min: 1, max: 1000 })
      .withMessage('Preference value must be 1 to 1000 characters.'),
  ],
  guestController.addGuestPreference,
)
router.get('/:guestId/notes', [guestIdValidation], guestController.getGuestNotes)
router.post(
  '/:guestId/notes',
  [
    guestIdValidation,
    body('note')
      .trim()
      .notEmpty()
      .withMessage('Note is required.')
      .isLength({ min: 2, max: 4000 })
      .withMessage('Note must be 2 to 4000 characters.'),
  ],
  guestController.addGuestNote,
)
router.patch(
  '/:guestId/vip',
  [
    guestIdValidation,
    body('isVip').isBoolean().withMessage('isVip must be true or false.'),
  ],
  guestController.setGuestVipStatus,
)

module.exports = router
