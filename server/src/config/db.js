const mongoose = require('mongoose')
const env = require('./env')

async function connectDb() {
  if (mongoose.connection.readyState === 1) {
    return mongoose.connection
  }

  await mongoose.connect(env.mongo.uri, {
    dbName: env.mongo.dbName || undefined,
  })

  return mongoose.connection
}

async function testDbConnection() {
  const connection = await connectDb()
  const pingResult = await connection.db.admin().ping()
  return {
    dbStatus: pingResult?.ok === 1 ? 1 : 0,
    serverTime: new Date().toISOString(),
  }
}

module.exports = { mongoose, connectDb, testDbConnection }
