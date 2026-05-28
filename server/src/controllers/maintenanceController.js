const { validationResult } = require('express-validator')
const maintenanceService = require('../services/maintenanceService')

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

function checkValidation(req, res) {
  const errors = validationResult(req)
  if (errors.isEmpty()) {
    return null
  }
  res.status(422).json(buildValidationErrorResponse(errors))
  return true
}

function handleControllerError(res, error, fallbackMessage) {
  return res.status(error.statusCode || 500).json({
    status: 'error',
    message: error.message || fallbackMessage,
  })
}

async function getMaintenanceRequests(req, res) {
  if (checkValidation(req, res)) {
    return
  }

  try {
    const response = await maintenanceService.getMaintenanceRequests({
      page: req.query.page,
      limit: req.query.limit,
      roomId: req.query.roomId,
      assignedToUserId: req.query.assignedToUserId,
      status: req.query.status,
      priority: req.query.priority,
    })

    return res.status(200).json({
      status: 'ok',
      data: response.requests,
      pagination: response.pagination,
    })
  } catch (error) {
    return handleControllerError(res, error, 'Unable to fetch maintenance requests.')
  }
}

async function getMaintenanceStaffOptions(req, res) {
  try {
    const options = await maintenanceService.getMaintenanceStaffOptions()
    return res.status(200).json({
      status: 'ok',
      data: options,
    })
  } catch (error) {
    return handleControllerError(res, error, 'Unable to fetch staff options.')
  }
}

async function createMaintenanceRequest(req, res) {
  if (checkValidation(req, res)) {
    return
  }

  try {
    const request = await maintenanceService.createMaintenanceRequest(
      {
        roomId: Number(req.body.room_id),
        issueCategory: req.body.issue_category,
        description: req.body.description,
        priority: req.body.priority,
        status: req.body.status,
        assignedToUserId: req.body.assigned_to_user_id
          ? Number(req.body.assigned_to_user_id)
          : null,
      },
      req.auth.userId,
    )

    return res.status(201).json({
      status: 'ok',
      message: 'Maintenance request created successfully.',
      data: request,
    })
  } catch (error) {
    return handleControllerError(res, error, 'Unable to create maintenance request.')
  }
}

async function updateMaintenanceStatus(req, res) {
  if (checkValidation(req, res)) {
    return
  }

  try {
    const request = await maintenanceService.updateMaintenanceStatus(req.params.requestId, {
      status: req.body.status,
      assignedToUserId: Object.prototype.hasOwnProperty.call(req.body, 'assigned_to_user_id')
        ? req.body.assigned_to_user_id
          ? Number(req.body.assigned_to_user_id)
          : null
        : undefined,
    })

    return res.status(200).json({
      status: 'ok',
      message: 'Maintenance request updated successfully.',
      data: request,
    })
  } catch (error) {
    return handleControllerError(res, error, 'Unable to update maintenance request.')
  }
}

module.exports = {
  getMaintenanceRequests,
  getMaintenanceStaffOptions,
  createMaintenanceRequest,
  updateMaintenanceStatus,
}
