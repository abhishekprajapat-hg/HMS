const dotenv = require('dotenv')

dotenv.config({ quiet: true })

const defaultClientUrls = ['http://localhost:5173', 'http://localhost:5174']

function parseClientUrls(rawValue) {
  const source = String(rawValue || '')
    .split(',')
    .map((value) => value.trim())
    .filter(Boolean)

  if (!source.length) {
    return defaultClientUrls
  }

  return [...new Set(source)]
}

const clientUrls = parseClientUrls(process.env.CLIENT_URLS || process.env.CLIENT_URL)

const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: Number(process.env.PORT) || 5000,
  clientUrl: clientUrls[0],
  clientUrls,
  jwtSecret: process.env.JWT_SECRET || 'change_this_secret',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '1d',
  mongo: {
    uri: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/hotel_crm',
    dbName: process.env.MONGODB_DB_NAME || 'hotel_crm',
  },
}

module.exports = env
