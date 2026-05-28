const { validationResult } = require('express-validator')
const paymentService = require('../services/paymentService')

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

async function addPayment(req, res) {
  if (checkValidation(req, res)) {
    return
  }

  try {
    const response = await paymentService.addPayment(
      {
        bookingId: Number(req.body.booking_id),
        amount: Number(req.body.amount),
        paymentMethod: req.body.payment_method,
        paymentDate: req.body.payment_date,
        transactionReference: req.body.transaction_reference,
        notes: req.body.notes,
      },
      req.auth.userId,
    )

    return res.status(201).json({
      status: 'ok',
      message: 'Payment added successfully.',
      data: response,
    })
  } catch (error) {
    return handleControllerError(res, error, 'Unable to add payment.')
  }
}

async function getPaymentHistoryByBookingId(req, res) {
  if (checkValidation(req, res)) {
    return
  }

  try {
    const response = await paymentService.getPaymentHistoryByBookingId(req.params.bookingId)
    return res.status(200).json({
      status: 'ok',
      data: response,
    })
  } catch (error) {
    return handleControllerError(res, error, 'Unable to fetch payment history.')
  }
}

module.exports = {
  addPayment,
  getPaymentHistoryByBookingId,
}
