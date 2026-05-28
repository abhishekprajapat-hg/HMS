const app = require('./app')
const env = require('./config/env')
const { testDbConnection } = require('./config/db')
const { ensureDefaultRoles } = require('./services/authService')

async function startServer() {
  try {
    await testDbConnection()
    await ensureDefaultRoles()
    console.log('MongoDB connection established.')
  } catch (error) {
    console.warn(
      `MongoDB connection check failed at startup: ${error.message}. Server will still run for debugging.`,
    )
  }

  app.listen(env.port, () => {
    console.log(`Hotel CRM API listening on port ${env.port}`)
  })
}

startServer()
