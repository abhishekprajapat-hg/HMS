const { validationResult } = require('express-validator')
const roomTypeService = require('../services/roomTypeService')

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

async function getRoomTypes(req, res) {
  if (checkValidation(req, res)) {
    return
  }

  try {
    const response = await roomTypeService.getRoomTypes({
      search: req.query.search,
      page: req.query.page,
      limit: req.query.limit,
    })
    return res.status(200).json({
      status: 'ok',
      data: response.roomTypes,
      pagination: response.pagination,
    })
  } catch (error) {
    return handleControllerError(res, error, 'Unable to fetch room types.')
  }
}

async function getRoomType(req, res) {
  if (checkValidation(req, res)) {
    return
  }

  try {
    const roomType = await roomTypeService.getRoomType(req.params.roomTypeId)
    return res.status(200).json({
      status: 'ok',
      data: roomType,
    })
  } catch (error) {
    return handleControllerError(res, error, 'Unable to fetch room type.')
  }
}

async function createRoomType(req, res) {
  if (checkValidation(req, res)) {
    return
  }

  try {
    const roomType = await roomTypeService.createRoomType(req.body)
    return res.status(201).json({
      status: 'ok',
      message: 'Room type created successfully.',
      data: roomType,
    })
  } catch (error) {
    return handleControllerError(res, error, 'Unable to create room type.')
  }
}

async function updateRoomType(req, res) {
  if (checkValidation(req, res)) {
    return
  }

  try {
    const roomType = await roomTypeService.updateRoomType(req.params.roomTypeId, req.body)
    return res.status(200).json({
      status: 'ok',
      message: 'Room type updated successfully.',
      data: roomType,
    })
  } catch (error) {
    return handleControllerError(res, error, 'Unable to update room type.')
  }
}

async function deleteRoomType(req, res) {
  if (checkValidation(req, res)) {
    return
  }

  try {
    await roomTypeService.deleteRoomType(req.params.roomTypeId)
    return res.status(200).json({
      status: 'ok',
      message: 'Room type deleted successfully.',
    })
  } catch (error) {
    return handleControllerError(res, error, 'Unable to delete room type.')
  }
}

module.exports = {
  getRoomTypes,
  getRoomType,
  createRoomType,
  updateRoomType,
  deleteRoomType,
}
