const ExcelJS = require('exceljs')
const { mongoose } = require('../config/db')
const { createHttpError } = require('../utils/httpError')

const EXCLUDED_FIELDS = new Set(['passwordHash'])
const DATE_FILTER_FIELDS = [
  'createdAt',
  'updatedAt',
  'paymentDate',
  'issuedDate',
  'reportedAt',
  'scheduledFor',
  'completedAt',
  'checkInDate',
  'checkOutDate',
]

function startOfDay(date) {
  const nextDate = new Date(date)
  nextDate.setHours(0, 0, 0, 0)
  return nextDate
}

function endOfDay(date) {
  const nextDate = new Date(date)
  nextDate.setHours(23, 59, 59, 999)
  return nextDate
}

function parseDate(value, fieldName) {
  const parsedDate = new Date(value)
  if (Number.isNaN(parsedDate.getTime())) {
    throw createHttpError(400, `${fieldName} must be a valid date.`)
  }
  return parsedDate
}

function getDateRange({ period, dateFrom, dateTo }) {
  const now = new Date()

  if (period === 'daily') {
    const targetDate = dateFrom ? parseDate(dateFrom, 'dateFrom') : now
    return {
      from: startOfDay(targetDate),
      to: endOfDay(targetDate),
      label: startOfDay(targetDate).toISOString().slice(0, 10),
    }
  }

  if (period === 'weekly') {
    const endDate = dateTo ? endOfDay(parseDate(dateTo, 'dateTo')) : endOfDay(now)
    const startDate = new Date(endDate)
    startDate.setDate(startDate.getDate() - 6)
    return {
      from: startOfDay(startDate),
      to: endDate,
      label: `${startOfDay(startDate).toISOString().slice(0, 10)}_to_${endDate
        .toISOString()
        .slice(0, 10)}`,
    }
  }

  if (period === 'range') {
    if (!dateFrom || !dateTo) {
      throw createHttpError(400, 'dateFrom and dateTo are required for range backups.')
    }

    const from = startOfDay(parseDate(dateFrom, 'dateFrom'))
    const to = endOfDay(parseDate(dateTo, 'dateTo'))

    if (from > to) {
      throw createHttpError(400, 'dateFrom cannot be after dateTo.')
    }

    return {
      from,
      to,
      label: `${from.toISOString().slice(0, 10)}_to_${to.toISOString().slice(0, 10)}`,
    }
  }

  throw createHttpError(400, 'period must be daily, weekly, or range.')
}

function buildDateQuery(from, to) {
  return {
    $or: DATE_FILTER_FIELDS.map((fieldName) => ({
      [fieldName]: {
        $gte: from,
        $lte: to,
      },
    })),
  }
}

function normalizeCellValue(value) {
  if (value === undefined || value === null) {
    return ''
  }

  if (value instanceof Date) {
    return value.toISOString()
  }

  if (typeof value === 'object') {
    if (value._bsontype === 'ObjectId') {
      return value.toString()
    }
    return JSON.stringify(value)
  }

  return value
}

function getDocumentColumns(documents) {
  const columns = []
  const seenColumns = new Set()

  documents.forEach((document) => {
    Object.keys(document).forEach((key) => {
      if (EXCLUDED_FIELDS.has(key) || seenColumns.has(key)) {
        return
      }
      seenColumns.add(key)
      columns.push(key)
    })
  })

  return columns
}

function styleWorksheet(worksheet) {
  worksheet.views = [{ state: 'frozen', ySplit: 1 }]
  worksheet.getRow(1).eachCell((cell) => {
    cell.font = { bold: true, color: { argb: 'FFFFFFFF' } }
    cell.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FF111827' },
    }
    cell.alignment = { vertical: 'middle' }
  })

  worksheet.columns.forEach((column) => {
    let maxLength = 12
    column.eachCell({ includeEmpty: true }, (cell) => {
      maxLength = Math.max(maxLength, String(cell.value || '').length + 2)
    })
    column.width = Math.min(maxLength, 42)
  })
}

async function createExcelBackup({ period, dateFrom, dateTo }) {
  const { from, to, label } = getDateRange({ period, dateFrom, dateTo })
  const db = mongoose.connection.db

  if (!db) {
    throw createHttpError(500, 'Database connection is not ready.')
  }

  const workbook = new ExcelJS.Workbook()
  workbook.creator = 'HMS'
  workbook.created = new Date()

  const summarySheet = workbook.addWorksheet('Summary')
  summarySheet.addRows([
    ['Database', db.databaseName],
    ['Period', period],
    ['From', from.toISOString()],
    ['To', to.toISOString()],
    ['Generated At', new Date().toISOString()],
    [],
    ['Collection', 'Documents'],
  ])

  const collections = await db.listCollections().toArray()
  const dateQuery = buildDateQuery(from, to)

  for (const collectionInfo of collections.sort((left, right) =>
    left.name.localeCompare(right.name),
  )) {
    const collection = db.collection(collectionInfo.name)
    const documents = await collection.find(dateQuery).sort({ id: 1, _id: 1 }).toArray()
    summarySheet.addRow([collectionInfo.name, documents.length])

    const worksheet = workbook.addWorksheet(collectionInfo.name.slice(0, 31))
    const columns = getDocumentColumns(documents)

    if (!columns.length) {
      worksheet.addRow(['No documents in selected period'])
      styleWorksheet(worksheet)
      continue
    }

    worksheet.addRow(columns)
    documents.forEach((document) => {
      worksheet.addRow(columns.map((column) => normalizeCellValue(document[column])))
    })
    styleWorksheet(worksheet)
  }

  styleWorksheet(summarySheet)

  const buffer = await workbook.xlsx.writeBuffer()
  return {
    buffer,
    filename: `hms_${period}_${label}.xlsx`,
  }
}

module.exports = {
  createExcelBackup,
}
