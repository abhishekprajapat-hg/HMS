import { Image, Plus, Upload, X } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { ROOM_STATUSES, getRoomStatusLabel } from '../config/roomStatuses'

const DEFAULT_FORM_STATE = {
  roomTypeId: '',
  roomNumber: '',
  floorNo: '',
  capacity: 2,
  imageUrl: '',
  status: 'available',
  notes: '',
}

const DEFAULT_ROOM_TYPE_STATE = {
  name: '',
  description: '',
  basePrice: '',
  maxOccupancy: 2,
}

const MAX_ROOM_PHOTO_BYTES = 5 * 1024 * 1024

function buildInitialState(initialValues) {
  if (!initialValues) {
    return { ...DEFAULT_FORM_STATE }
  }

  return {
    roomTypeId: initialValues.roomTypeId ?? '',
    roomNumber: initialValues.roomNumber ?? '',
    floorNo: initialValues.floorNo ?? '',
    capacity: initialValues.capacity ?? 2,
    imageUrl: initialValues.imageUrl ?? '',
    status: initialValues.status ?? 'available',
    notes: initialValues.notes ?? '',
  }
}

function getSubmitErrorMessage(error) {
  const validationErrors = error?.response?.data?.errors
  if (Array.isArray(validationErrors) && validationErrors.length) {
    return validationErrors
      .map((item) => item.message)
      .filter(Boolean)
      .join(' ')
  }

  return error?.response?.data?.message || 'Unable to save room.'
}

function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result)
    reader.onerror = () => reject(reader.error)
    reader.readAsDataURL(file)
  })
}

function RoomFormModal({
  isOpen,
  onClose,
  onSubmit,
  onCreateRoomType,
  canCreateRoomType = false,
  roomTypes = [],
  initialValues = null,
  submitting = false,
}) {
  const [formData, setFormData] = useState(DEFAULT_FORM_STATE)
  const [roomTypeForm, setRoomTypeForm] = useState(DEFAULT_ROOM_TYPE_STATE)
  const [showRoomTypeForm, setShowRoomTypeForm] = useState(false)
  const [savingRoomType, setSavingRoomType] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')

  useEffect(() => {
    if (!isOpen) {
      return
    }
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setFormData(buildInitialState(initialValues))
    setRoomTypeForm(DEFAULT_ROOM_TYPE_STATE)
    setShowRoomTypeForm(false)
    setErrorMessage('')
  }, [isOpen, initialValues])

  const modalTitle = useMemo(
    () => (initialValues ? 'Edit Room' : 'Add Room'),
    [initialValues],
  )

  if (!isOpen) {
    return null
  }

  function handleChange(fieldName, value) {
    setFormData((current) => ({
      ...current,
      [fieldName]: value,
    }))
  }

  function handleRoomTypeChange(fieldName, value) {
    setRoomTypeForm((current) => ({
      ...current,
      [fieldName]: value,
    }))
  }

  async function handleCreateRoomType() {
    setErrorMessage('')

    const payload = {
      name: String(roomTypeForm.name || '').trim(),
      description: String(roomTypeForm.description || '').trim() || null,
      basePrice:
        roomTypeForm.basePrice === '' || roomTypeForm.basePrice === null
          ? 0
          : Number(roomTypeForm.basePrice),
      maxOccupancy: Number(roomTypeForm.maxOccupancy || 2),
    }

    if (!payload.name) {
      setErrorMessage('Room type name is required.')
      return
    }

    if (Number.isNaN(payload.basePrice) || payload.basePrice < 0) {
      setErrorMessage('Base price must be a non-negative number.')
      return
    }

    if (Number.isNaN(payload.maxOccupancy) || payload.maxOccupancy < 1) {
      setErrorMessage('Max occupancy must be at least 1.')
      return
    }

    setSavingRoomType(true)
    try {
      const createdRoomType = await onCreateRoomType(payload)
      if (createdRoomType?.id) {
        handleChange('roomTypeId', String(createdRoomType.id))
      }
      setRoomTypeForm(DEFAULT_ROOM_TYPE_STATE)
      setShowRoomTypeForm(false)
    } catch (error) {
      setErrorMessage(getSubmitErrorMessage(error))
    } finally {
      setSavingRoomType(false)
    }
  }

  async function handlePhotoFileChange(event) {
    const [file] = event.target.files || []
    if (!file) {
      return
    }

    if (!file.type.startsWith('image/')) {
      setErrorMessage('Please select an image file.')
      event.target.value = ''
      return
    }

    if (file.size > MAX_ROOM_PHOTO_BYTES) {
      setErrorMessage('Photo cannot exceed 5 MB.')
      event.target.value = ''
      return
    }

    try {
      const dataUrl = await readFileAsDataUrl(file)
      handleChange('imageUrl', dataUrl)
      setErrorMessage('')
    } catch {
      setErrorMessage('Unable to read selected photo.')
    } finally {
      event.target.value = ''
    }
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setErrorMessage('')

    if (!formData.roomTypeId) {
      setErrorMessage('Please select a room type.')
      return
    }

    if (!String(formData.roomNumber || '').trim()) {
      setErrorMessage('Room number is required.')
      return
    }

    const payload = {
      roomTypeId: Number(formData.roomTypeId),
      roomNumber: String(formData.roomNumber).trim(),
      floorNo: formData.floorNo === '' ? null : Number(formData.floorNo),
      capacity: Number(formData.capacity || 2),
      imageUrl: String(formData.imageUrl || '').trim() || null,
      status: formData.status,
      notes: String(formData.notes || '').trim() || null,
    }

    if (Number.isNaN(payload.roomTypeId) || payload.roomTypeId <= 0) {
      setErrorMessage('Room type is invalid.')
      return
    }

    if (payload.floorNo !== null && Number.isNaN(payload.floorNo)) {
      setErrorMessage('Floor must be a valid number.')
      return
    }

    if (Number.isNaN(payload.capacity) || payload.capacity < 1) {
      setErrorMessage('Capacity must be at least 1.')
      return
    }

    try {
      await onSubmit(payload)
    } catch (error) {
      setErrorMessage(getSubmitErrorMessage(error))
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
      <div className="flex max-h-[calc(100vh-2rem)] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <h2 className="text-lg font-bold text-slate-900">{modalTitle}</h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-200 p-2 text-slate-500 hover:bg-slate-50"
            aria-label="Close room form"
          >
            <X size={16} />
          </button>
        </div>

        <form className="flex min-h-0 flex-1 flex-col" onSubmit={handleSubmit}>
          <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-5">
          {errorMessage ? (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
              {errorMessage}
            </div>
          ) : null}

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <label className="space-y-1 text-sm">
              <span className="font-semibold text-slate-700">Room Type</span>
              <div className="flex gap-2">
                <select
                  value={formData.roomTypeId}
                  onChange={(event) => handleChange('roomTypeId', event.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2"
                  required
                >
                  <option value="">Select room type</option>
                  {roomTypes.map((type) => (
                    <option key={type.id} value={type.id}>
                      {type.name}
                    </option>
                  ))}
                </select>
                {canCreateRoomType ? (
                  <button
                    type="button"
                    onClick={() => setShowRoomTypeForm((current) => !current)}
                    className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-slate-200 px-3 py-2 font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    <Plus size={14} />
                    Type
                  </button>
                ) : null}
              </div>
            </label>

            <label className="space-y-1 text-sm">
              <span className="font-semibold text-slate-700">Room Number</span>
              <input
                type="text"
                value={formData.roomNumber}
                onChange={(event) => handleChange('roomNumber', event.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2"
                placeholder="e.g. 304"
                required
              />
            </label>

            <label className="space-y-1 text-sm">
              <span className="font-semibold text-slate-700">Floor</span>
              <input
                type="number"
                value={formData.floorNo}
                onChange={(event) => handleChange('floorNo', event.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2"
                placeholder="e.g. 3"
              />
            </label>

            <label className="space-y-1 text-sm">
              <span className="font-semibold text-slate-700">Capacity</span>
              <input
                type="number"
                min={1}
                value={formData.capacity}
                onChange={(event) => handleChange('capacity', event.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2"
              />
            </label>
          </div>

          {showRoomTypeForm ? (
            <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50/40 p-4">
              <div className="mb-3 flex items-center justify-between gap-3">
                <h3 className="text-sm font-bold text-slate-900">Create Room Type</h3>
                <button
                  type="button"
                  onClick={() => setShowRoomTypeForm(false)}
                  className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Close
                </button>
              </div>

              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                <label className="space-y-1 text-sm">
                  <span className="font-semibold text-slate-700">Type Name</span>
                  <input
                    type="text"
                    value={roomTypeForm.name}
                    onChange={(event) => handleRoomTypeChange('name', event.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2"
                    placeholder="e.g. Deluxe"
                  />
                </label>

                <label className="space-y-1 text-sm">
                  <span className="font-semibold text-slate-700">Base Price</span>
                  <input
                    type="number"
                    min={0}
                    value={roomTypeForm.basePrice}
                    onChange={(event) => handleRoomTypeChange('basePrice', event.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2"
                    placeholder="e.g. 5500"
                  />
                </label>

                <label className="space-y-1 text-sm">
                  <span className="font-semibold text-slate-700">Max Occupancy</span>
                  <input
                    type="number"
                    min={1}
                    value={roomTypeForm.maxOccupancy}
                    onChange={(event) => handleRoomTypeChange('maxOccupancy', event.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2"
                  />
                </label>

                <label className="space-y-1 text-sm">
                  <span className="font-semibold text-slate-700">Description</span>
                  <input
                    type="text"
                    value={roomTypeForm.description}
                    onChange={(event) => handleRoomTypeChange('description', event.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2"
                    placeholder="Optional"
                  />
                </label>
              </div>

              <button
                type="button"
                onClick={handleCreateRoomType}
                className="mt-3 inline-flex items-center gap-2 rounded-lg bg-slate-900 px-3 py-2 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-60"
                disabled={savingRoomType}
              >
                <Plus size={14} />
                {savingRoomType ? 'Saving Type...' : 'Create & Select Type'}
              </button>
            </div>
          ) : null}

          <label className="space-y-1 text-sm">
            <span className="font-semibold text-slate-700">Room Photo</span>
            <div className="grid grid-cols-1 gap-3 md:grid-cols-[1fr_120px]">
              <div className="space-y-2">
                <input
                  type="text"
                  value={formData.imageUrl}
                  onChange={(event) => handleChange('imageUrl', event.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2"
                  placeholder="Paste photo URL or choose a file"
                />
                <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50">
                  <Upload size={14} />
                  Choose Photo
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={handlePhotoFileChange}
                  />
                </label>
              </div>
              <div className="flex h-20 items-center justify-center overflow-hidden rounded-lg border border-slate-200 bg-slate-50">
                {formData.imageUrl ? (
                  <img
                    src={formData.imageUrl}
                    alt=""
                    className="h-full w-full object-cover"
                    onError={(event) => {
                      event.currentTarget.style.display = 'none'
                    }}
                  />
                ) : (
                  <Image size={18} className="text-slate-400" />
                )}
              </div>
            </div>
          </label>

          <label className="space-y-1 text-sm">
            <span className="font-semibold text-slate-700">Status</span>
            <select
              value={formData.status}
              onChange={(event) => handleChange('status', event.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2"
            >
              {ROOM_STATUSES.map((status) => (
                <option key={status} value={status}>
                  {getRoomStatusLabel(status)}
                </option>
              ))}
            </select>
          </label>

          <label className="space-y-1 text-sm">
            <span className="font-semibold text-slate-700">Notes</span>
            <textarea
              value={formData.notes}
              onChange={(event) => handleChange('notes', event.target.value)}
              className="h-24 w-full rounded-lg border border-slate-300 px-3 py-2"
              placeholder="Optional notes"
            />
          </label>
          </div>

          <div className="flex flex-wrap justify-end gap-2 border-t border-slate-200 bg-white px-5 py-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              disabled={submitting}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-lg bg-black px-4 py-2 text-sm font-semibold text-white hover:bg-slate-900 disabled:opacity-60"
              disabled={submitting}
            >
              {submitting ? 'Saving...' : initialValues ? 'Update Room' : 'Create Room'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

export default RoomFormModal
