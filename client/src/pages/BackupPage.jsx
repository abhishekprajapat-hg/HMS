import { CalendarDays, CalendarRange, Download, FileSpreadsheet } from 'lucide-react'
import { useMemo, useState } from 'react'
import { downloadExcelBackup } from '../services/backupService'

function getToday() {
  return new Date().toISOString().slice(0, 10)
}

function getWeekStart() {
  const date = new Date()
  date.setDate(date.getDate() - 6)
  return date.toISOString().slice(0, 10)
}

function BackupPage() {
  const [dailyDate, setDailyDate] = useState(getToday)
  const [weekTo, setWeekTo] = useState(getToday)
  const [dateFrom, setDateFrom] = useState(getWeekStart)
  const [dateTo, setDateTo] = useState(getToday)
  const [downloading, setDownloading] = useState('')
  const [message, setMessage] = useState('')
  const [errorMessage, setErrorMessage] = useState('')

  const rangePreview = useMemo(() => {
    if (!dateFrom || !dateTo) {
      return 'Select start and end dates'
    }
    return `${dateFrom} to ${dateTo}`
  }, [dateFrom, dateTo])

  async function handleDownload(kind, params) {
    setDownloading(kind)
    setMessage('')
    setErrorMessage('')

    try {
      const filename = await downloadExcelBackup(params)
      setMessage(`Downloaded ${filename}`)
    } catch (error) {
      setErrorMessage(error?.response?.data?.message || 'Unable to download backup.')
    } finally {
      setDownloading('')
    }
  }

  return (
    <main className="w-full space-y-5 p-4 md:p-6">
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Excel Backup Center
            </p>
            <h3 className="mt-1 text-xl font-bold text-slate-900">Download HMS data backups</h3>
            <p className="mt-1 max-w-2xl text-sm text-slate-500">
              Export selected production data into Excel sheets for reporting, offline review, or
              manual archival.
            </p>
          </div>
          <div className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-slate-900 text-white">
            <FileSpreadsheet size={22} />
          </div>
        </div>
      </section>

      {message ? (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-700">
          {message}
        </div>
      ) : null}

      {errorMessage ? (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-700">
          {errorMessage}
        </div>
      ) : null}

      <section className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-5 flex items-center gap-3">
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100 text-slate-700">
              <CalendarDays size={18} />
            </span>
            <div>
              <h4 className="font-bold text-slate-900">Daily Backup</h4>
              <p className="text-sm text-slate-500">Records created or updated on one date.</p>
            </div>
          </div>

          <label className="block text-sm font-semibold text-slate-700">
            Date
            <input
              type="date"
              value={dailyDate}
              onChange={(event) => setDailyDate(event.target.value)}
              className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </label>

          <button
            type="button"
            disabled={downloading === 'daily'}
            onClick={() =>
              handleDownload('daily', {
                period: 'daily',
                dateFrom: dailyDate,
              })
            }
            className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-60"
          >
            <Download size={16} />
            {downloading === 'daily' ? 'Preparing...' : 'Download Daily Excel'}
          </button>
        </article>

        <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-5 flex items-center gap-3">
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100 text-slate-700">
              <CalendarRange size={18} />
            </span>
            <div>
              <h4 className="font-bold text-slate-900">Weekly Backup</h4>
              <p className="text-sm text-slate-500">Last 7 days ending on the selected date.</p>
            </div>
          </div>

          <label className="block text-sm font-semibold text-slate-700">
            Week ending
            <input
              type="date"
              value={weekTo}
              onChange={(event) => setWeekTo(event.target.value)}
              className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </label>

          <button
            type="button"
            disabled={downloading === 'weekly'}
            onClick={() =>
              handleDownload('weekly', {
                period: 'weekly',
                dateTo: weekTo,
              })
            }
            className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-60"
          >
            <Download size={16} />
            {downloading === 'weekly' ? 'Preparing...' : 'Download Weekly Excel'}
          </button>
        </article>

        <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-5 flex items-center gap-3">
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100 text-slate-700">
              <FileSpreadsheet size={18} />
            </span>
            <div>
              <h4 className="font-bold text-slate-900">Range Backup</h4>
              <p className="text-sm text-slate-500">{rangePreview}</p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="block text-sm font-semibold text-slate-700">
              From
              <input
                type="date"
                value={dateFrom}
                onChange={(event) => setDateFrom(event.target.value)}
                className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </label>
            <label className="block text-sm font-semibold text-slate-700">
              To
              <input
                type="date"
                value={dateTo}
                onChange={(event) => setDateTo(event.target.value)}
                className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </label>
          </div>

          <button
            type="button"
            disabled={downloading === 'range'}
            onClick={() =>
              handleDownload('range', {
                period: 'range',
                dateFrom,
                dateTo,
              })
            }
            className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-60"
          >
            <Download size={16} />
            {downloading === 'range' ? 'Preparing...' : 'Download Range Excel'}
          </button>
        </article>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-5 text-sm text-slate-600 shadow-sm">
        <p className="font-semibold text-slate-900">Included data</p>
        <p className="mt-1">
          Each download creates one Excel workbook with a Summary sheet and one sheet per database
          collection. Password hashes are excluded from exports.
        </p>
      </section>
    </main>
  )
}

export default BackupPage
