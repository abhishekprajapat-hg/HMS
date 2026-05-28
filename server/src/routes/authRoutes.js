const express = require('express')
const { body } = require('express-validator')
const authController = require('../controllers/authController')
const authMiddleware = require('../middlewares/authMiddleware')
const { ALLOWED_ROLES } = require('../utils/roleUtils')

const router = express.Router()

router.post(
  '/register',
  [
    body('fullName')
      .trim()
      .notEmpty()
      .withMessage('Full name is required.')
      .isLength({ min: 2, max: 120 })
      .withMessage('Full name must be 2 to 120 characters.'),
    body('email')
      .trim()
      .notEmpty()
      .withMessage('Email is required.')
      .isEmail()
      .withMessage('Invalid email format.'),
    body('phone')
      .optional({ values: 'falsy' })
      .trim()
      .isLength({ min: 8, max: 30 })
      .withMessage('Phone must be between 8 and 30 characters.'),
    body('password')
      .notEmpty()
      .withMessage('Password is required.')
      .isLength({ min: 6, max: 64 })
      .withMessage('Password must be 6 to 64 characters.'),
    body('role')
      .optional({ values: 'falsy' })
      .trim()
      .toLowerCase()
      .isIn(ALLOWED_ROLES)
      .withMessage(`Role must be one of: ${ALLOWED_ROLES.join(', ')}`),
  ],
  authController.registerUser,
)

router.post(
  '/login',
  [
    body('email')
      .trim()
      .notEmpty()
      .withMessage('Email is required.')
      .isEmail()
      .withMessage('Invalid email format.'),
    body('password').notEmpty().withMessage('Password is required.'),
  ],
  authController.loginUser,
)

router.get('/me', authMiddleware, authController.getCurrentUser)

module.exports = router
