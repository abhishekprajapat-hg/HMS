const { verifyAccessToken } = require('../services/tokenService')

function authMiddleware(req, res, next) {
  const authHeader = req.headers.authorization || ''
  const [scheme, token] = authHeader.split(' ')

  if (scheme !== 'Bearer' || !token) {
    return res.status(401).json({
      status: 'error',
      message: 'Unauthorized. Missing or invalid token.',
    })
  }

  try {
    const decoded = verifyAccessToken(token)
    req.auth = decoded
    return next()
  } catch (error) {
    return res.status(401).json({
      status: 'error',
      message: 'Unauthorized. Token is invalid or expired.',
    })
  }
}

module.exports = authMiddleware
