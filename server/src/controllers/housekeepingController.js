const { validationResult } = require('express-validator')
const housekeepingService = require('../services/housekeepingService')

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

async function getHousekeepingDashboard(req, res) {
  try {
    const dashboard = await housekeepingService.getHousekeepingDashboard()
    return res.status(200).json({
      status: 'ok',
      data: dashboard,
    })
  } catch (error) {
    return handleControllerError(res, error, 'Unable to fetch housekeeping dashboard.')
  }
}

async function getHousekeepingTasks(req, res) {
  if (checkValidation(req, res)) {
    return
  }

  try {
    const response = await housekeepingService.getHousekeepingTasks({
      page: req.query.page,
      limit: req.query.limit,
      roomId: req.query.roomId,
      assignedToUserId: req.query.assignedToUserId,
      status: req.query.status,
      taskType: req.query.taskType,
    })

    return res.status(200).json({
      status: 'ok',
      data: response.tasks,
      pagination: response.pagination,
    })
  } catch (error) {
    return handleControllerError(res, error, 'Unable to fetch housekeeping tasks.')
  }
}

async function getHousekeepingStaffOptions(req, res) {
  try {
    const options = await housekeepingService.getHousekeepingStaffOptions()
    return res.status(200).json({
      status: 'ok',
      data: options,
    })
  } catch (error) {
    return handleControllerError(res, error, 'Unable to fetch staff options.')
  }
}

async function createHousekeepingTask(req, res) {
  if (checkValidation(req, res)) {
    return
  }

  try {
    const task = await housekeepingService.createHousekeepingTask(
      {
        roomId: Number(req.body.room_id),
        bookingId: req.body.booking_id ? Number(req.body.booking_id) : null,
        taskType: req.body.task_type,
        priority: req.body.priority,
        status: req.body.status,
        scheduledFor: req.body.scheduled_for,
        assignedToUserId: req.body.assigned_to_user_id
          ? Number(req.body.assigned_to_user_id)
          : null,
        notes: req.body.notes,
      },
      req.auth.userId,
    )

    return res.status(201).json({
      status: 'ok',
      message: 'Housekeeping task created successfully.',
      data: task,
    })
  } catch (error) {
    return handleControllerError(res, error, 'Unable to create housekeeping task.')
  }
}

async function assignHousekeepingTask(req, res) {
  if (checkValidation(req, res)) {
    return
  }

  try {
    const task = await housekeepingService.assignHousekeepingTask(
      req.params.taskId,
      req.body.assigned_to_user_id ? Number(req.body.assigned_to_user_id) : null,
    )

    return res.status(200).json({
      status: 'ok',
      message: 'Task assignment updated successfully.',
      data: task,
    })
  } catch (error) {
    return handleControllerError(res, error, 'Unable to assign housekeeping task.')
  }
}

async function updateHousekeepingTaskStatus(req, res) {
  if (checkValidation(req, res)) {
    return
  }

  try {
    const task = await housekeepingService.updateHousekeepingTaskStatus(
      req.params.taskId,
      req.body.status,
    )

    return res.status(200).json({
      status: 'ok',
      message: 'Task status updated successfully.',
      data: task,
    })
  } catch (error) {
    return handleControllerError(res, error, 'Unable to update task status.')
  }
}

module.exports = {
  getHousekeepingDashboard,
  getHousekeepingTasks,
  getHousekeepingStaffOptions,
  createHousekeepingTask,
  assignHousekeepingTask,
  updateHousekeepingTaskStatus,
}
