const express = require('express')
const { getApiHealth, getDbHealth } = require('../controllers/healthController')

const router = express.Router()

router.get('/', getApiHealth)
router.get('/db', getDbHealth)

module.exports = router
