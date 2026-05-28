const { validationResult } = require('express-validator')
const guestService = require('../services/guestService')

function buildValidationErrorResponse(validationErrors) {
  return {
    status: 'error',
    message: 'Validation failed.',
    errors: validationErrors.array().map((item) => ({
      field: item.path,
      message: item.msg,
    })),
  }
}

function handleControllerError(res, error, fallbackMessage) {
  return res.status(error.statusCode || 500).json({
    status: 'error',
    message: error.message || fallbackMessage,
  })
}

function checkValidation(req, res) {
  const errors = validationResult(req)
  if (errors.isEmpty()) {
    return null
  }
  res.status(422).json(buildValidationErrorResponse(errors))
  return true
}

async function createGuest(req, res) {
  if (checkValidation(req, res)) {
    return
  }

  try {
    const guest = await guestService.createGuest(req.body)
    return res.status(201).json({
      status: 'ok',
      message: 'Guest created successfully.',
      data: guest,
    })
  } catch (error) {
    return handleControllerError(res, error, 'Unable to create guest.')
  }
}

async function getGuests(req, res) {
  try {
    const response = await guestService.getGuests({
      search: req.query.search,
      page: req.query.page,
      limit: req.query.limit,
      status: req.query.status,
      vip: req.query.vip,
    })

    return res.status(200).json({
      status: 'ok',
      data: response.guests,
      pagination: response.pagination,
    })
  } catch (error) {
    return handleControllerError(res, error, 'Unable to fetch guests.')
  }
}

async function getGuestProfile(req, res) {
  try {
    const guest = await guestService.getGuestProfile(req.params.guestId)
    return res.status(200).json({
      status: 'ok',
      data: guest,
    })
  } catch (error) {
    return handleControllerError(res, error, 'Unable to fetch guest profile.')
  }
}

async function updateGuest(req, res) {
  if (checkValidation(req, res)) {
    return
  }

  try {
    const guest = await guestService.updateGuest(req.params.guestId, req.body)
    return res.status(200).json({
      status: 'ok',
      message: 'Guest updated successfully.',
      data: guest,
    })
  } catch (error) {
    return handleControllerError(res, error, 'Unable to update guest.')
  }
}

async function deactivateGuest(req, res) {
  try {
    await guestService.deactivateGuest(req.params.guestId)
    return res.status(200).json({
      status: 'ok',
      message: 'Guest marked inactive successfully.',
    })
  } catch (error) {
    return handleControllerError(res, error, 'Unable to deactivate guest.')
  }
}

async function getGuestBookingHistory(req, res) {
  try {
    const bookings = await guestService.getGuestBookingHistory(req.params.guestId)
    return res.status(200).json({
      status: 'ok',
      data: bookings,
    })
  } catch (error) {
    return handleControllerError(res, error, 'Unable to fetch booking history.')
  }
}

async function getGuestPreferences(req, res) {
  try {
    const preferences = await guestService.getGuestPreferences(req.params.guestId)
    return res.status(200).json({
      status: 'ok',
      data: preferences,
    })
  } catch (error) {
    return handleControllerError(res, error, 'Unable to fetch guest preferences.')
  }
}

async function addGuestPreference(req, res) {
  if (checkValidation(req, res)) {
    return
  }

  try {
    const preferences = await guestService.addGuestPreference(
      req.params.guestId,
      req.body,
      req.auth.userId,
    )
    return res.status(200).json({
      status: 'ok',
      message: 'Guest preference saved successfully.',
      data: preferences,
    })
  } catch (error) {
    return handleControllerError(res, error, 'Unable to save guest preference.')
  }
}

async function getGuestNotes(req, res) {
  try {
    const notes = await guestService.getGuestNotes(req.params.guestId)
    return res.status(200).json({
      status: 'ok',
      data: notes,
    })
  } catch (error) {
    return handleControllerError(res, error, 'Unable to fetch guest notes.')
  }
}

async function addGuestNote(req, res) {
  if (checkValidation(req, res)) {
    return
  }

  try {
    const notes = await guestService.addGuestNote(
      req.params.guestId,
      req.body,
      req.auth.userId,
    )
    return res.status(200).json({
      status: 'ok',
      message: 'Guest note added successfully.',
      data: notes,
    })
  } catch (error) {
    return handleControllerError(res, error, 'Unable to save guest note.')
  }
}

async function setGuestVipStatus(req, res) {
  if (checkValidation(req, res)) {
    return
  }

  try {
    const guest = await guestService.setGuestVipStatus(req.params.guestId, req.body.isVip)
    return res.status(200).json({
      status: 'ok',
      message: 'Guest VIP status updated successfully.',
      data: guest,
    })
  } catch (error) {
    return handleControllerError(res, error, 'Unable to update VIP status.')
  }
}

module.exports = {
  createGuest,
  getGuests,
  getGuestProfile,
  updateGuest,
  deactivateGuest,
  getGuestBookingHistory,
  getGuestPreferences,
  addGuestPreference,
  getGuestNotes,
  addGuestNote,
  setGuestVipStatus,
}
