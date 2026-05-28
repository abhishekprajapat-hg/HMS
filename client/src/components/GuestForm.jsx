import { useEffect } from 'react'
import { useForm } from 'react-hook-form'

const DEFAULT_VALUES = {
  firstName: '',
  lastName: '',
  email: '',
  phone: '',
  dateOfBirth: '',
  gender: '',
  nationality: '',
  idDocumentType: '',
  idDocumentNumber: '',
  addressLine1: '',
  addressLine2: '',
  city: '',
  state: '',
  country: '',
  postalCode: '',
  status: 'active',
  isVip: false,
}

function normalizeInitialValues(values) {
  return {
    ...DEFAULT_VALUES,
    ...values,
    isVip: Boolean(values?.isVip),
  }
}

function GuestForm({ initialValues, onSubmit, submitLabel, loading }) {
  const normalizedValues = normalizeInitialValues(initialValues)
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({
    defaultValues: normalizedValues,
  })

  useEffect(() => {
    reset(normalizeInitialValues(initialValues))
  }, [initialValues, reset])

  return (
    <form className="space-y-5" onSubmit={handleSubmit(onSubmit)}>
      <section className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <label className="space-y-1">
          <span className="text-sm font-medium text-slate-700">First Name</span>
          <input
            type="text"
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            {...register('firstName', { required: 'First name is required.' })}
          />
          {errors.firstName ? (
            <small className="text-xs text-rose-600">{errors.firstName.message}</small>
          ) : null}
        </label>

        <label className="space-y-1">
          <span className="text-sm font-medium text-slate-700">Last Name</span>
          <input
            type="text"
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            {...register('lastName', { required: 'Last name is required.' })}
          />
          {errors.lastName ? (
            <small className="text-xs text-rose-600">{errors.lastName.message}</small>
          ) : null}
        </label>

        <label className="space-y-1">
          <span className="text-sm font-medium text-slate-700">Email</span>
          <input
            type="email"
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            {...register('email')}
          />
        </label>

        <label className="space-y-1">
          <span className="text-sm font-medium text-slate-700">Phone</span>
          <input
            type="text"
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            {...register('phone')}
          />
        </label>

        <label className="space-y-1">
          <span className="text-sm font-medium text-slate-700">Date Of Birth</span>
          <input
            type="date"
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            {...register('dateOfBirth')}
          />
        </label>

        <label className="space-y-1">
          <span className="text-sm font-medium text-slate-700">Gender</span>
          <select
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            {...register('gender')}
          >
            <option value="">Select gender</option>
            <option value="male">Male</option>
            <option value="female">Female</option>
            <option value="other">Other</option>
            <option value="prefer_not_to_say">Prefer not to say</option>
          </select>
        </label>

        <label className="space-y-1">
          <span className="text-sm font-medium text-slate-700">Nationality</span>
          <input
            type="text"
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            {...register('nationality')}
          />
        </label>

        <label className="space-y-1">
          <span className="text-sm font-medium text-slate-700">Status</span>
          <select
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            {...register('status')}
          >
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
            <option value="blacklisted">Blacklisted</option>
          </select>
        </label>

        <label className="space-y-1">
          <span className="text-sm font-medium text-slate-700">ID Document Type</span>
          <input
            type="text"
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            {...register('idDocumentType')}
          />
        </label>

        <label className="space-y-1">
          <span className="text-sm font-medium text-slate-700">ID Document Number</span>
          <input
            type="text"
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            {...register('idDocumentNumber')}
          />
        </label>

        <label className="space-y-1 md:col-span-2">
          <span className="text-sm font-medium text-slate-700">Address Line 1</span>
          <input
            type="text"
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            {...register('addressLine1')}
          />
        </label>

        <label className="space-y-1 md:col-span-2">
          <span className="text-sm font-medium text-slate-700">Address Line 2</span>
          <input
            type="text"
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            {...register('addressLine2')}
          />
        </label>

        <label className="space-y-1">
          <span className="text-sm font-medium text-slate-700">City</span>
          <input
            type="text"
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            {...register('city')}
          />
        </label>

        <label className="space-y-1">
          <span className="text-sm font-medium text-slate-700">State</span>
          <input
            type="text"
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            {...register('state')}
          />
        </label>

        <label className="space-y-1">
          <span className="text-sm font-medium text-slate-700">Country</span>
          <input
            type="text"
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            {...register('country')}
          />
        </label>

        <label className="space-y-1">
          <span className="text-sm font-medium text-slate-700">Postal Code</span>
          <input
            type="text"
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            {...register('postalCode')}
          />
        </label>
      </section>

      <label className="flex items-center gap-2 text-sm text-slate-700">
        <input type="checkbox" className="h-4 w-4 rounded border-slate-300" {...register('isVip')} />
        Mark as VIP guest
      </label>

      <button
        type="submit"
        disabled={isSubmitting || loading}
        className="rounded-lg bg-black px-4 py-2 text-sm font-semibold text-white hover:bg-slate-900 disabled:opacity-60"
      >
        {isSubmitting ? 'Saving...' : submitLabel}
      </button>
    </form>
  )
}

export default GuestForm
