const { validationResult } = require('express-validator')
const { getInvoiceByBookingId } = require('../services/invoiceService')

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

async function getInvoiceForBooking(req, res) {
  if (checkValidation(req, res)) {
    return
  }

  try {
    const invoice = await getInvoiceByBookingId(req.params.bookingId)
    return res.status(200).json({
      status: 'ok',
      data: invoice,
    })
  } catch (error) {
    return res.status(error.statusCode || 500).json({
      status: 'error',
      message: error.message || 'Unable to fetch invoice.',
    })
  }
}

module.exports = {
  getInvoiceForBooking,
}
