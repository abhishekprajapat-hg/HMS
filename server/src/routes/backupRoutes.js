const express = require('express')
const backupController = require('../controllers/backupController')
const authMiddleware = require('../middlewares/authMiddleware')
const roleMiddleware = require('../middlewares/roleMiddleware')

const router = express.Router()

router.use(authMiddleware)
router.use(roleMiddleware(['admin']))

router.get('/excel', backupController.downloadExcelBackup)

module.exports = router
