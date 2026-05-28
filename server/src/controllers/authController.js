const { validationResult } = require('express-validator')
const authService = require('../services/authService')
const { getUserById } = require('../services/userService')

function buildValidationErrorResponse(result) {
  return {
    status: 'error',
    message: 'Validation failed.',
    errors: result.array().map((item) => ({
      field: item.path,
      message: item.msg,
    })),
  }
}

async function registerUser(req, res) {
  const errors = validationResult(req)
  if (!errors.isEmpty()) {
    return res.status(422).json(buildValidationErrorResponse(errors))
  }

  try {
    const createdUser = await authService.createUser({
      fullName: req.body.fullName,
      email: req.body.email,
      phone: req.body.phone,
      password: req.body.password,
      role: req.body.role,
    })

    return res.status(201).json({
      status: 'ok',
      message: 'User registered successfully.',
      user: createdUser,
    })
  } catch (error) {
    return res.status(error.statusCode || 500).json({
      status: 'error',
      message: error.message || 'Unable to register user.',
    })
  }
}

async function loginUser(req, res) {
  const errors = validationResult(req)
  if (!errors.isEmpty()) {
    return res.status(422).json(buildValidationErrorResponse(errors))
  }

  try {
    const response = await authService.loginUser({
      email: req.body.email,
      password: req.body.password,
    })

    return res.status(200).json({
      status: 'ok',
      message: 'Login successful.',
      ...response,
    })
  } catch (error) {
    return res.status(error.statusCode || 500).json({
      status: 'error',
      message: error.message || 'Unable to login.',
    })
  }
}

async function getCurrentUser(req, res) {
  try {
    const user = await getUserById(req.auth.userId)
    if (!user) {
      return res.status(404).json({
        status: 'error',
        message: 'User not found.',
      })
    }

    return res.status(200).json({
      status: 'ok',
      user,
    })
  } catch (error) {
    return res.status(500).json({
      status: 'error',
      message: 'Unable to fetch current user.',
    })
  }
}

module.exports = {
  registerUser,
  loginUser,
  getCurrentUser,
}
