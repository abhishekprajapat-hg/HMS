const { validationResult } = require('express-validator')
const bookingService = require('../services/bookingService')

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

async function getBookings(req, res) {
  if (checkValidation(req, res)) {
    return
  }

  try {
    const response = await bookingService.getBookings({
      search: req.query.search,
      page: req.query.page,
      limit: req.query.limit,
      roomId: req.query.roomId,
      guestId: req.query.guestId,
      bookingStatus: req.query.bookingStatus,
      paymentStatus: req.query.paymentStatus,
      dateFrom: req.query.dateFrom,
      dateTo: req.query.dateTo,
    })

    return res.status(200).json({
      status: 'ok',
      data: response.bookings,
      pagination: response.pagination,
    })
  } catch (error) {
    return handleControllerError(res, error, 'Unable to fetch bookings.')
  }
}

async function getBooking(req, res) {
  if (checkValidation(req, res)) {
    return
  }

  try {
    const booking = await bookingService.getBooking(req.params.bookingId)
    return res.status(200).json({
      status: 'ok',
      data: booking,
    })
  } catch (error) {
    return handleControllerError(res, error, 'Unable to fetch booking details.')
  }
}

async function checkRoomAvailability(req, res) {
  if (checkValidation(req, res)) {
    return
  }

  try {
    const availability = await bookingService.checkRoomAvailabilityByDateRange({
      roomId: Number(req.query.roomId),
      checkInDate: req.query.checkInDate,
      checkOutDate: req.query.checkOutDate,
      excludeBookingId: req.query.excludeBookingId ? Number(req.query.excludeBookingId) : null,
    })

    return res.status(200).json({
      status: 'ok',
      data: availability,
    })
  } catch (error) {
    return handleControllerError(res, error, 'Unable to check room availability.')
  }
}

async function createBooking(req, res) {
  if (checkValidation(req, res)) {
    return
  }

  try {
    const booking = await bookingService.createBooking(
      {
        guestId: Number(req.body.guest_id),
        roomId: Number(req.body.room_id),
        checkInDate: req.body.check_in_date,
        checkOutDate: req.body.check_out_date,
        adults: req.body.adults,
        children: req.body.children,
        totalAmount: req.body.total_amount,
        discount: req.body.discount,
        tax: req.body.tax,
        finalAmount: req.body.final_amount,
        bookingStatus: req.body.booking_status,
        paymentStatus: req.body.payment_status,
        paidAmount: req.body.paid_amount,
        specialRequests: req.body.special_requests,
      },
      req.auth.userId,
    )

    return res.status(201).json({
      status: 'ok',
      message: 'Booking created successfully.',
      data: booking,
    })
  } catch (error) {
    return handleControllerError(res, error, 'Unable to create booking.')
  }
}

async function updateBooking(req, res) {
  if (checkValidation(req, res)) {
    return
  }

  const payload = {}
  if (Object.prototype.hasOwnProperty.call(req.body, 'guest_id')) {
    payload.guestId = Number(req.body.guest_id)
  }
  if (Object.prototype.hasOwnProperty.call(req.body, 'room_id')) {
    payload.roomId = Number(req.body.room_id)
  }
  if (Object.prototype.hasOwnProperty.call(req.body, 'check_in_date')) {
    payload.checkInDate = req.body.check_in_date
  }
  if (Object.prototype.hasOwnProperty.call(req.body, 'check_out_date')) {
    payload.checkOutDate = req.body.check_out_date
  }
  if (Object.prototype.hasOwnProperty.call(req.body, 'adults')) {
    payload.adults = req.body.adults
  }
  if (Object.prototype.hasOwnProperty.call(req.body, 'children')) {
    payload.children = req.body.children
  }
  if (Object.prototype.hasOwnProperty.call(req.body, 'total_amount')) {
    payload.totalAmount = req.body.total_amount
  }
  if (Object.prototype.hasOwnProperty.call(req.body, 'discount')) {
    payload.discount = req.body.discount
  }
  if (Object.prototype.hasOwnProperty.call(req.body, 'tax')) {
    payload.tax = req.body.tax
  }
  if (Object.prototype.hasOwnProperty.call(req.body, 'final_amount')) {
    payload.finalAmount = req.body.final_amount
  }
  if (Object.prototype.hasOwnProperty.call(req.body, 'booking_status')) {
    payload.bookingStatus = req.body.booking_status
  }
  if (Object.prototype.hasOwnProperty.call(req.body, 'payment_status')) {
    payload.paymentStatus = req.body.payment_status
  }
  if (Object.prototype.hasOwnProperty.call(req.body, 'paid_amount')) {
    payload.paidAmount = req.body.paid_amount
  }
  if (Object.prototype.hasOwnProperty.call(req.body, 'special_requests')) {
    payload.specialRequests = req.body.special_requests
  }

  try {
    const booking = await bookingService.updateBooking(req.params.bookingId, payload)
    return res.status(200).json({
      status: 'ok',
      message: 'Booking updated successfully.',
      data: booking,
    })
  } catch (error) {
    return handleControllerError(res, error, 'Unable to update booking.')
  }
}

async function cancelBooking(req, res) {
  if (checkValidation(req, res)) {
    return
  }

  try {
    const booking = await bookingService.cancelBooking(req.params.bookingId)
    return res.status(200).json({
      status: 'ok',
      message: 'Booking cancelled successfully.',
      data: booking,
    })
  } catch (error) {
    return handleControllerError(res, error, 'Unable to cancel booking.')
  }
}

async function checkInGuest(req, res) {
  if (checkValidation(req, res)) {
    return
  }

  try {
    const booking = await bookingService.checkInGuest(req.params.bookingId)
    return res.status(200).json({
      status: 'ok',
      message: 'Guest checked in successfully.',
      data: booking,
    })
  } catch (error) {
    return handleControllerError(res, error, 'Unable to check in guest.')
  }
}

async function checkOutGuest(req, res) {
  if (checkValidation(req, res)) {
    return
  }

  try {
    const booking = await bookingService.checkOutGuest(req.params.bookingId)
    return res.status(200).json({
      status: 'ok',
      message: 'Guest checked out successfully.',
      data: booking,
    })
  } catch (error) {
    return handleControllerError(res, error, 'Unable to check out guest.')
  }
}

module.exports = {
  getBookings,
  getBooking,
  checkRoomAvailability,
  createBooking,
  updateBooking,
  cancelBooking,
  checkInGuest,
  checkOutGuest,
}
