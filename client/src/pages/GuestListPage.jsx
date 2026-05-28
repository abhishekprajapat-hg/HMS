import { Crown, Search, UserPlus, Users } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { deactivateGuest, fetchGuests } from '../services/guestService'

function GuestListPage() {
  const [guests, setGuests] = useState([])
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 1,
  })
  const [searchInput, setSearchInput] = useState('')
  const [searchText, setSearchText] = useState('')
  const [loading, setLoading] = useState(true)
  const [errorMessage, setErrorMessage] = useState('')

  async function loadGuests(pageToLoad = 1, searchValue = searchText) {
    setLoading(true)
    setErrorMessage('')

    try {
      const response = await fetchGuests({
        page: pageToLoad,
        limit: 10,
        search: searchValue || undefined,
      })
      setGuests(response.data || [])
      setPagination(response.pagination || { page: 1, limit: 10, total: 0, totalPages: 1 })
    } catch (error) {
      setErrorMessage(error?.response?.data?.message || 'Unable to load guest list.')
      setGuests([])
      setPagination({
        page: 1,
        limit: 10,
        total: 0,
        totalPages: 1,
      })
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    let isMounted = true

    async function loadInitialGuests() {
      setLoading(true)
      setErrorMessage('')

      try {
        const response = await fetchGuests({
          page: 1,
          limit: 10,
          search: searchText || undefined,
        })

        if (!isMounted) {
          return
        }

        setGuests(response.data || [])
        setPagination(response.pagination || { page: 1, limit: 10, total: 0, totalPages: 1 })
      } catch (error) {
        if (!isMounted) {
          return
        }
        setErrorMessage(error?.response?.data?.message || 'Unable to load guest list.')
        setGuests([])
        setPagination({
          page: 1,
          limit: 10,
          total: 0,
          totalPages: 1,
        })
      } finally {
        if (isMounted) {
          setLoading(false)
        }
      }
    }

    loadInitialGuests()

    return () => {
      isMounted = false
    }
  }, [searchText])

  async function handleDeactivate(guestId) {
    const confirmed = window.confirm(
      'Are you sure you want to mark this guest as inactive?',
    )
    if (!confirmed) {
      return
    }

    try {
      await deactivateGuest(guestId)
      await loadGuests(pagination.page, searchText)
    } catch (error) {
      setErrorMessage(error?.response?.data?.message || 'Unable to deactivate guest.')
    }
  }

  function handleSearchSubmit(event) {
    event.preventDefault()
    setSearchText(searchInput.trim())
  }

  const totalVipGuests = guests.filter((guest) => guest.isVip).length

  return (
    <main className="w-full space-y-5 p-4 md:p-6">
      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="flex justify-end">
          <Link
            to="/guests/new"
            className="inline-flex items-center gap-2 rounded-lg bg-black px-3 py-2 text-sm font-semibold text-white hover:bg-slate-900"
          >
            <UserPlus size={16} />
            Add Guest
          </Link>
        </div>
      </section>

      <section className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <article className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <p className="text-sm text-slate-500">Guests In View</p>
          <p className="mt-2 text-2xl font-bold text-slate-900">{guests.length}</p>
        </article>
        <article className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <p className="text-sm text-slate-500">VIP In View</p>
          <p className="mt-2 text-2xl font-bold text-amber-600">{totalVipGuests}</p>
        </article>
        <article className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <p className="text-sm text-slate-500">Total Guests</p>
          <p className="mt-2 text-2xl font-bold text-slate-900">{pagination.total}</p>
        </article>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <form className="flex flex-col gap-3 sm:flex-row" onSubmit={handleSearchSubmit}>
          <div className="relative flex-1">
            <Search
              size={16}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              type="text"
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder="Search by name, phone, email"
              className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-sm"
            />
          </div>
          <button
            type="submit"
            className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800"
          >
            Search
          </button>
        </form>
      </section>

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        {errorMessage ? (
          <div className="border-b border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
            {errorMessage}
          </div>
        ) : null}

        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-left">
            <thead>
              <tr className="text-xs uppercase text-slate-500">
                <th className="px-4 py-3">Guest</th>
                <th className="px-4 py-3">Contact</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">VIP</th>
                <th className="px-4 py-3">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {loading ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-slate-500">
                    Loading guests...
                  </td>
                </tr>
              ) : guests.length ? (
                guests.map((guest) => (
                  <tr key={guest.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3">
                      <p className="font-semibold text-slate-900">{guest.fullName}</p>
                      <p className="text-xs text-slate-500">ID: {guest.id}</p>
                    </td>
                    <td className="px-4 py-3 text-slate-600">
                      <p>{guest.phone || '-'}</p>
                      <p className="text-xs">{guest.email || '-'}</p>
                    </td>
                    <td className="px-4 py-3">
                      <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold capitalize text-slate-700">
                        {guest.status}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      {guest.isVip ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-1 text-xs font-semibold text-amber-700">
                          <Crown size={12} />
                          VIP
                        </span>
                      ) : (
                        <span className="text-xs text-slate-400">No</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-2">
                        <Link
                          to={`/guests/${guest.id}`}
                          className="rounded-md border border-slate-200 px-2 py-1 text-xs font-semibold text-slate-600 hover:bg-slate-100"
                        >
                          View
                        </Link>
                        <Link
                          to={`/guests/${guest.id}/edit`}
                          className="rounded-md border border-slate-200 px-2 py-1 text-xs font-semibold text-slate-600 hover:bg-slate-100"
                        >
                          Edit
                        </Link>
                        <button
                          type="button"
                          onClick={() => handleDeactivate(guest.id)}
                          className="rounded-md border border-rose-200 px-2 py-1 text-xs font-semibold text-rose-600 hover:bg-rose-50"
                        >
                          Inactive
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={5} className="px-4 py-12 text-center">
                    <div className="mx-auto flex max-w-sm flex-col items-center gap-3 text-slate-500">
                      <Users size={24} />
                      <p className="text-sm">No guests found for this search.</p>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="flex items-center justify-between border-t border-slate-200 px-4 py-3 text-sm">
          <p className="text-slate-500">
            Page {pagination.page} of {pagination.totalPages}
          </p>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={pagination.page <= 1 || loading}
              onClick={() => loadGuests(pagination.page - 1, searchText)}
              className="rounded-lg border border-slate-200 px-3 py-1.5 font-semibold text-slate-600 hover:bg-slate-100 disabled:opacity-50"
            >
              Previous
            </button>
            <button
              type="button"
              disabled={pagination.page >= pagination.totalPages || loading}
              onClick={() => loadGuests(pagination.page + 1, searchText)}
              className="rounded-lg border border-slate-200 px-3 py-1.5 font-semibold text-slate-600 hover:bg-slate-100 disabled:opacity-50"
            >
              Next
            </button>
          </div>
        </div>
      </section>
    </main>
  )
}

export default GuestListPage
