const { validationResult } = require('express-validator')
const customerBookingService = require('../services/customerBookingService')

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

async function getCustomerBookings(req, res) {
  const errors = validationResult(req)
  if (!errors.isEmpty()) {
    return res.status(422).json(buildValidationErrorResponse(errors))
  }

  try {
    const response = await customerBookingService.getCustomerBookings(req.auth.userId, {
      page: req.query.page,
      limit: req.query.limit,
      search: req.query.search,
      bookingStatus: req.query.bookingStatus,
    })

    return res.status(200).json({
      status: 'ok',
      data: response.bookings,
      pagination: response.pagination,
      guest: response.guest,
    })
  } catch (error) {
    return handleControllerError(res, error, 'Unable to fetch your bookings.')
  }
}

async function getCustomerBookingById(req, res) {
  const errors = validationResult(req)
  if (!errors.isEmpty()) {
    return res.status(422).json(buildValidationErrorResponse(errors))
  }

  try {
    const booking = await customerBookingService.getCustomerBookingById(
      req.auth.userId,
      req.params.bookingId,
    )

    return res.status(200).json({
      status: 'ok',
      data: booking,
    })
  } catch (error) {
    return handleControllerError(res, error, 'Unable to fetch booking details.')
  }
}

async function cancelCustomerBooking(req, res) {
  const errors = validationResult(req)
  if (!errors.isEmpty()) {
    return res.status(422).json(buildValidationErrorResponse(errors))
  }

  try {
    const booking = await customerBookingService.cancelCustomerBooking(
      req.auth.userId,
      req.params.bookingId,
    )

    return res.status(200).json({
      status: 'ok',
      message: 'Booking cancelled successfully.',
      data: booking,
    })
  } catch (error) {
    return handleControllerError(res, error, 'Unable to cancel booking.')
  }
}

async function createCustomerBooking(req, res) {
  const errors = validationResult(req)
  if (!errors.isEmpty()) {
    return res.status(422).json(buildValidationErrorResponse(errors))
  }

  try {
    const response = await customerBookingService.createCustomerBooking(req.auth.userId, {
      roomId: req.body.room_id,
      checkInDate: req.body.check_in_date,
      checkOutDate: req.body.check_out_date,
      adults: req.body.adults,
      children: req.body.children,
      specialRequests: req.body.special_requests,
      couponCode: req.body.coupon_code,
      paymentMode: req.body.payment_mode,
    })

    return res.status(201).json({
      status: 'ok',
      message: 'Booking request placed successfully.',
      data: response.booking,
      pricing: response.pricing,
    })
  } catch (error) {
    return handleControllerError(res, error, 'Unable to create your booking.')
  }
}

module.exports = {
  cancelCustomerBooking,
  createCustomerBooking,
  getCustomerBookingById,
  getCustomerBookings,
}
