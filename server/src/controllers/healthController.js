const { testDbConnection } = require('../config/db')
const env = require('../config/env')

function getApiHealth(req, res) {
  res.status(200).json({
    status: 'ok',
    message: 'Hotel CRM API is running.',
    environment: env.nodeEnv,
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
  })
}

async function getDbHealth(req, res) {
  try {
    const pingResult = await testDbConnection()

    res.status(200).json({
      status: 'ok',
      message: 'MongoDB connection test successful.',
      timestamp: new Date().toISOString(),
      queryResult: pingResult,
    })
  } catch (error) {
    res.status(500).json({
      status: 'error',
      message: 'MongoDB connection test failed.',
      timestamp: new Date().toISOString(),
      error: error.message,
    })
  }
}

module.exports = { getApiHealth, getDbHealth }
