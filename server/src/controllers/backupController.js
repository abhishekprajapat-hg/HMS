const backupService = require('../services/backupService')

async function downloadExcelBackup(req, res, next) {
  try {
    const { buffer, filename } = await backupService.createExcelBackup({
      period: req.query.period || 'daily',
      dateFrom: req.query.dateFrom,
      dateTo: req.query.dateTo,
    })

    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    )
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`)
    res.setHeader('Content-Length', buffer.length)
    return res.send(buffer)
  } catch (error) {
    return next(error)
  }
}

module.exports = {
  downloadExcelBackup,
}
