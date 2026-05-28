import http from './http'

const BACKUP_DOWNLOAD_TIMEOUT_MS = 120000

function getFilenameFromDisposition(disposition) {
  const match = /filename="([^"]+)"/.exec(disposition || '')
  return match?.[1] || 'hms-backup.xlsx'
}

async function getErrorMessage(error) {
  const fallback = 'Unable to download backup.'
  const data = error?.response?.data

  if (!data) {
    return error?.code === 'ECONNABORTED'
      ? 'Backup is taking too long. Please try a smaller date range.'
      : fallback
  }

  if (data instanceof Blob) {
    try {
      const text = await data.text()
      const payload = JSON.parse(text)
      return payload?.message || fallback
    } catch {
      return fallback
    }
  }

  return data?.message || fallback
}

function triggerDownload(blob, filename) {
  const objectUrl = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = objectUrl
  link.download = filename
  document.body.appendChild(link)
  link.click()
  link.remove()
  URL.revokeObjectURL(objectUrl)
}

export async function downloadExcelBackup(params) {
  try {
    const response = await http.get('/api/backups/excel', {
      params,
      responseType: 'blob',
      timeout: BACKUP_DOWNLOAD_TIMEOUT_MS,
    })

    const filename = getFilenameFromDisposition(response.headers['content-disposition'])
    triggerDownload(response.data, filename)
    return filename
  } catch (error) {
    throw new Error(await getErrorMessage(error))
  }
}
