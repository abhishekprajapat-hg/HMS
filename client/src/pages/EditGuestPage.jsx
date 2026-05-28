import { PencilLine } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import GuestForm from '../components/GuestForm'
import { fetchGuestProfile, updateGuest } from '../services/guestService'

function EditGuestPage() {
  const { guestId } = useParams()
  const navigate = useNavigate()
  const [guest, setGuest] = useState(null)
  const [loading, setLoading] = useState(true)
  const [errorMessage, setErrorMessage] = useState('')

  useEffect(() => {
    let isMounted = true

    async function loadGuest() {
      setLoading(true)
      setErrorMessage('')
      try {
        const response = await fetchGuestProfile(guestId)
        if (!isMounted) {
          return
        }
        setGuest(response.data)
      } catch (error) {
        if (!isMounted) {
          return
        }
        setErrorMessage(error?.response?.data?.message || 'Unable to load guest profile.')
      } finally {
        if (isMounted) {
          setLoading(false)
        }
      }
    }

    loadGuest()
    return () => {
      isMounted = false
    }
  }, [guestId])

  async function handleUpdateGuest(formValues) {
    setErrorMessage('')
    try {
      await updateGuest(guestId, formValues)
      navigate(`/guests/${guestId}`)
    } catch (error) {
      setErrorMessage(error?.response?.data?.message || 'Unable to update guest.')
    }
  }

  return (
    <main className="w-full space-y-5 p-4 md:p-6">
      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="flex justify-end">
          <Link
            to={`/guests/${guestId}`}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-50"
          >
            <PencilLine size={15} />
            Back to Profile
          </Link>
        </div>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        {errorMessage ? (
          <div className="mb-4 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
            {errorMessage}
          </div>
        ) : null}

        {loading ? (
          <p className="text-sm text-slate-500">Loading guest profile...</p>
        ) : (
          <GuestForm
            initialValues={guest}
            onSubmit={handleUpdateGuest}
            submitLabel="Save Changes"
            loading={loading}
          />
        )}
      </section>
    </main>
  )
}

export default EditGuestPage
