const { validationResult } = require('express-validator')
const roomService = require('../services/roomService')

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

async function getRooms(req, res) {
  if (checkValidation(req, res)) {
    return
  }

  try {
    const response = await roomService.getRooms({
      search: req.query.search,
      page: req.query.page,
      limit: req.query.limit,
      status: req.query.status,
      roomTypeId: req.query.roomTypeId,
      floorNo: req.query.floorNo,
    })

    return res.status(200).json({
      status: 'ok',
      data: response.rooms,
      pagination: response.pagination,
    })
  } catch (error) {
    return handleControllerError(res, error, 'Unable to fetch rooms.')
  }
}

async function getRoom(req, res) {
  if (checkValidation(req, res)) {
    return
  }

  try {
    const room = await roomService.getRoom(req.params.roomId)
    return res.status(200).json({
      status: 'ok',
      data: room,
    })
  } catch (error) {
    return handleControllerError(res, error, 'Unable to fetch room details.')
  }
}

async function createRoom(req, res) {
  if (checkValidation(req, res)) {
    return
  }

  try {
    const room = await roomService.createRoom(req.body)
    return res.status(201).json({
      status: 'ok',
      message: 'Room created successfully.',
      data: room,
    })
  } catch (error) {
    return handleControllerError(res, error, 'Unable to create room.')
  }
}

async function updateRoom(req, res) {
  if (checkValidation(req, res)) {
    return
  }

  try {
    const room = await roomService.updateRoom(req.params.roomId, req.body)
    return res.status(200).json({
      status: 'ok',
      message: 'Room updated successfully.',
      data: room,
    })
  } catch (error) {
    return handleControllerError(res, error, 'Unable to update room.')
  }
}

async function updateRoomStatus(req, res) {
  if (checkValidation(req, res)) {
    return
  }

  try {
    const room = await roomService.updateRoomStatus(req.params.roomId, req.body.status)
    return res.status(200).json({
      status: 'ok',
      message: 'Room status updated successfully.',
      data: room,
    })
  } catch (error) {
    return handleControllerError(res, error, 'Unable to update room status.')
  }
}

async function deleteRoom(req, res) {
  if (checkValidation(req, res)) {
    return
  }

  try {
    await roomService.deleteRoom(req.params.roomId)
    return res.status(200).json({
      status: 'ok',
      message: 'Room deleted successfully.',
    })
  } catch (error) {
    return handleControllerError(res, error, 'Unable to delete room.')
  }
}

module.exports = {
  getRooms,
  getRoom,
  createRoom,
  updateRoom,
  updateRoomStatus,
  deleteRoom,
}
