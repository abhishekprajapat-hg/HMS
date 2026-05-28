const dashboardService = require('../services/adminDashboardService')

function buildEmptyDashboardData() {
  return {
    summary: {
      totalRooms: 0,
      availableRooms: 0,
      occupiedRooms: 0,
      totalBookings: 0,
      revenue: 0,
      pendingPayments: 0,
    },
    recentBookings: [],
    occupancyChart: [],
    revenueChart: [],
  }
}

async function getAdminDashboardOverview(req, res) {
  try {
    const [summary, recentBookings, occupancyChart, revenueChart] = await Promise.all([
      dashboardService.getSummaryCards(),
      dashboardService.getRecentBookings(),
      dashboardService.getOccupancyChartData(),
      dashboardService.getRevenueChartData(),
    ])

    return res.status(200).json({
      status: 'ok',
      data: {
        summary,
        recentBookings,
        occupancyChart,
        revenueChart,
      },
    })
  } catch (error) {
    return res.status(200).json({
      status: 'ok',
      data: buildEmptyDashboardData(),
      fallback: true,
      message: 'Dashboard data unavailable. Showing empty state.',
    })
  }
}

async function getAdminDashboardSummary(req, res) {
  try {
    const summary = await dashboardService.getSummaryCards()
    return res.status(200).json({
      status: 'ok',
      data: summary,
    })
  } catch (error) {
    return res.status(200).json({
      status: 'ok',
      data: buildEmptyDashboardData().summary,
      fallback: true,
      message: 'Summary unavailable. Showing empty state.',
    })
  }
}

async function getAdminRecentBookings(req, res) {
  try {
    const recentBookings = await dashboardService.getRecentBookings()
    return res.status(200).json({
      status: 'ok',
      data: recentBookings,
    })
  } catch (error) {
    return res.status(200).json({
      status: 'ok',
      data: [],
      fallback: true,
      message: 'Recent bookings unavailable. Showing empty state.',
    })
  }
}

async function getAdminCharts(req, res) {
  try {
    const [occupancyChart, revenueChart] = await Promise.all([
      dashboardService.getOccupancyChartData(),
      dashboardService.getRevenueChartData(),
    ])

    return res.status(200).json({
      status: 'ok',
      data: {
        occupancyChart,
        revenueChart,
      },
    })
  } catch (error) {
    return res.status(200).json({
      status: 'ok',
      data: {
        occupancyChart: [],
        revenueChart: [],
      },
      fallback: true,
      message: 'Chart data unavailable. Showing empty state.',
    })
  }
}

module.exports = {
  getAdminDashboardOverview,
  getAdminDashboardSummary,
  getAdminRecentBookings,
  getAdminCharts,
}
