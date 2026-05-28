const { validationResult } = require('express-validator')
const publicBookingService = require('../services/publicBookingService')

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

function handleControllerError(res, error, fallbackMessage) {
  return res.status(error.statusCode || 500).json({
    status: 'error',
    message: error.message || fallbackMessage,
  })
}

async function getPublicRooms(req, res) {
  const errors = validationResult(req)
  if (!errors.isEmpty()) {
    return res.status(422).json(buildValidationErrorResponse(errors))
  }

  try {
    const response = await publicBookingService.getPublicRooms({
      page: req.query.page,
      limit: req.query.limit,
      search: req.query.search,
      roomTypeId: req.query.roomTypeId,
      guests: req.query.guests,
      checkInDate: req.query.checkInDate,
      checkOutDate: req.query.checkOutDate,
      availableOnly: req.query.availableOnly,
    })

    return res.status(200).json({
      status: 'ok',
      data: response.rooms,
      pagination: response.pagination,
      filters: response.filters,
    })
  } catch (error) {
    return handleControllerError(res, error, 'Unable to fetch public rooms.')
  }
}

async function getPublicRoomById(req, res) {
  const errors = validationResult(req)
  if (!errors.isEmpty()) {
    return res.status(422).json(buildValidationErrorResponse(errors))
  }

  try {
    const response = await publicBookingService.getPublicRoomById(req.params.roomId, {
      checkInDate: req.query.checkInDate,
      checkOutDate: req.query.checkOutDate,
    })

    return res.status(200).json({
      status: 'ok',
      data: response.room,
      filters: response.filters,
    })
  } catch (error) {
    return handleControllerError(res, error, 'Unable to fetch room details.')
  }
}

module.exports = {
  getPublicRooms,
  getPublicRoomById,
}
