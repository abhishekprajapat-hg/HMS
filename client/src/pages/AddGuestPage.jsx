import { UserPlus } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import GuestForm from '../components/GuestForm'
import { createGuest } from '../services/guestService'

function AddGuestPage() {
  const navigate = useNavigate()
  const [errorMessage, setErrorMessage] = useState('')

  async function handleCreateGuest(formValues) {
    setErrorMessage('')
    try {
      await createGuest(formValues)
      navigate('/guests')
    } catch (error) {
      setErrorMessage(error?.response?.data?.message || 'Unable to create guest.')
    }
  }

  return (
    <main className="w-full space-y-5 p-4 md:p-6">
      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="flex justify-end">
          <Link
            to="/guests"
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-50"
          >
            <UserPlus size={15} />
            Back to Guest List
          </Link>
        </div>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        {errorMessage ? (
          <div className="mb-4 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
            {errorMessage}
          </div>
        ) : null}
        <GuestForm
          initialValues={null}
          onSubmit={handleCreateGuest}
          submitLabel="Create Guest"
          loading={false}
        />
      </section>
    </main>
  )
}

export default AddGuestPage
