import http from './http'

function getFilenameFromDisposition(disposition) {
  const match = /filename="([^"]+)"/.exec(disposition || '')
  return match?.[1] || 'hms-backup.xlsx'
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
  const response = await http.get('/api/backups/excel', {
    params,
    responseType: 'blob',
  })

  const filename = getFilenameFromDisposition(response.headers['content-disposition'])
  triggerDownload(response.data, filename)
  return filename
}
