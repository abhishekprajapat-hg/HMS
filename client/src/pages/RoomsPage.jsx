import { BedDouble, Eye, Pencil, Plus, Search, Trash2 } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import RoomFormModal from '../components/RoomFormModal'
import { ROOM_STATUSES, getRoomStatusBadgeClass, getRoomStatusLabel } from '../config/roomStatuses'
import { useAuth } from '../hooks/useAuth'
import {
  createRoom,
  deleteRoom,
  fetchRooms,
  updateRoom,
  updateRoomStatus,
} from '../services/roomService'
import { createRoomType, fetchRoomTypes } from '../services/roomTypeService'

function RoomsPage() {
  const { user } = useAuth()
  const [rooms, setRooms] = useState([])
  const [roomTypes, setRoomTypes] = useState([])
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 1,
  })
  const [searchInput, setSearchInput] = useState('')
  const [searchText, setSearchText] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [roomTypeFilter, setRoomTypeFilter] = useState('')
  const [floorFilter, setFloorFilter] = useState('')
  const [loading, setLoading] = useState(true)
  const [errorMessage, setErrorMessage] = useState('')
  const [isRoomModalOpen, setIsRoomModalOpen] = useState(false)
  const [editingRoom, setEditingRoom] = useState(null)
  const [savingRoom, setSavingRoom] = useState(false)
  const [statusUpdatingRoomId, setStatusUpdatingRoomId] = useState(null)

  const canManageRooms = useMemo(
    () => ['admin', 'manager', 'receptionist'].includes(user?.role),
    [user?.role],
  )
  const canUpdateRoomStatus = useMemo(
    () => ['admin', 'manager', 'receptionist', 'housekeeping'].includes(user?.role),
    [user?.role],
  )
  const canCreateRoomType = useMemo(
    () => ['admin', 'manager', 'receptionist'].includes(user?.role),
    [user?.role],
  )

  async function loadRooms(
    pageToLoad = 1,
    {
      search = searchText,
      status = statusFilter,
      roomTypeId = roomTypeFilter,
      floorNo = floorFilter,
    } = {},
  ) {
    setLoading(true)
    setErrorMessage('')

    try {
      const response = await fetchRooms({
        page: pageToLoad,
        limit: 10,
        search: search || undefined,
        status: status || undefined,
        roomTypeId: roomTypeId || undefined,
        floorNo: floorNo || undefined,
      })
      setRooms(response.data || [])
      setPagination(response.pagination || { page: 1, limit: 10, total: 0, totalPages: 1 })
    } catch (error) {
      setErrorMessage(error?.response?.data?.message || 'Unable to load rooms.')
      setRooms([])
      setPagination({ page: 1, limit: 10, total: 0, totalPages: 1 })
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    let isMounted = true

    async function loadInitialRoomTypes() {
      try {
        const response = await fetchRoomTypes({ page: 1, limit: 100 })
        if (!isMounted) {
          return
        }
        setRoomTypes(response.data || [])
      } catch {
        if (isMounted) {
          setRoomTypes([])
        }
      }
    }

    loadInitialRoomTypes()

    return () => {
      isMounted = false
    }
  }, [])

  useEffect(() => {
    let isMounted = true

    async function loadFilteredRooms() {
      setLoading(true)
      setErrorMessage('')

      try {
        const response = await fetchRooms({
          page: 1,
          limit: 10,
          search: searchText || undefined,
          status: statusFilter || undefined,
          roomTypeId: roomTypeFilter || undefined,
          floorNo: floorFilter || undefined,
        })

        if (!isMounted) {
          return
        }

        setRooms(response.data || [])
        setPagination(response.pagination || { page: 1, limit: 10, total: 0, totalPages: 1 })
      } catch (error) {
        if (!isMounted) {
          return
        }

        setErrorMessage(error?.response?.data?.message || 'Unable to load rooms.')
        setRooms([])
        setPagination({ page: 1, limit: 10, total: 0, totalPages: 1 })
      } finally {
        if (isMounted) {
          setLoading(false)
        }
      }
    }

    loadFilteredRooms()

    return () => {
      isMounted = false
    }
  }, [searchText, statusFilter, roomTypeFilter, floorFilter])

  function handleSearchSubmit(event) {
    event.preventDefault()
    setSearchText(searchInput.trim())
  }

  function openCreateModal() {
    setEditingRoom(null)
    setIsRoomModalOpen(true)
  }

  function openEditModal(room) {
    setEditingRoom(room)
    setIsRoomModalOpen(true)
  }

  function closeModal() {
    if (savingRoom) {
      return
    }
    setIsRoomModalOpen(false)
    setEditingRoom(null)
  }

  async function handleRoomSubmit(payload) {
    setSavingRoom(true)
    setErrorMessage('')

    try {
      if (editingRoom) {
        await updateRoom(editingRoom.id, payload)
      } else {
        await createRoom(payload)
      }
      setIsRoomModalOpen(false)
      setEditingRoom(null)
      await loadRooms(editingRoom ? pagination.page : 1)
    } catch (error) {
      setErrorMessage(error?.response?.data?.message || 'Unable to save room.')
      throw error
    } finally {
      setSavingRoom(false)
    }
  }

  async function handleRoomTypeCreate(payload) {
    const response = await createRoomType(payload)
    const createdRoomType = response.data
    if (createdRoomType) {
      setRoomTypes((currentRoomTypes) => {
        if (currentRoomTypes.some((type) => type.id === createdRoomType.id)) {
          return currentRoomTypes
        }
        return [createdRoomType, ...currentRoomTypes]
      })
    }
    return createdRoomType
  }

  async function handleDelete(roomId) {
    const confirmed = window.confirm('Delete this room?')
    if (!confirmed) {
      return
    }

    try {
      await deleteRoom(roomId)
      await loadRooms(pagination.page)
    } catch (error) {
      setErrorMessage(error?.response?.data?.message || 'Unable to delete room.')
    }
  }

  async function handleStatusChange(room, status) {
    if (!canUpdateRoomStatus || !status || status === room.status) {
      return
    }

    setStatusUpdatingRoomId(room.id)
    setErrorMessage('')
    try {
      const response = await updateRoomStatus(room.id, status)
      setRooms((currentRooms) =>
        currentRooms.map((item) => (item.id === room.id ? { ...item, ...response.data } : item)),
      )
    } catch (error) {
      setErrorMessage(error?.response?.data?.message || 'Unable to update room status.')
    } finally {
      setStatusUpdatingRoomId(null)
    }
  }

  const availableInView = rooms.filter((room) => room.status === 'available').length

  return (
    <>
      <main className="w-full space-y-5 p-4 md:p-6">
        <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex flex-wrap justify-end gap-2">
            {canManageRooms ? (
              <button
                type="button"
                onClick={openCreateModal}
                className="inline-flex items-center gap-2 rounded-lg bg-black px-3 py-2 text-sm font-semibold text-white hover:bg-slate-900"
              >
                <Plus size={16} />
                Add Room
              </button>
            ) : null}
          </div>
        </section>

        <section className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <article className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <p className="text-sm text-slate-500">Rooms In View</p>
            <p className="mt-2 text-2xl font-bold text-slate-900">{rooms.length}</p>
          </article>
          <article className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <p className="text-sm text-slate-500">Available In View</p>
            <p className="mt-2 text-2xl font-bold text-black">{availableInView}</p>
          </article>
          <article className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <p className="text-sm text-slate-500">Total Rooms</p>
            <p className="mt-2 text-2xl font-bold text-slate-900">{pagination.total}</p>
          </article>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <form className="grid grid-cols-1 gap-3 lg:grid-cols-5" onSubmit={handleSearchSubmit}>
            <div className="relative lg:col-span-2">
              <Search
                size={16}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                type="text"
                value={searchInput}
                onChange={(event) => setSearchInput(event.target.value)}
                placeholder="Search by room number or type"
                className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-sm"
              />
            </div>

            <select
              value={roomTypeFilter}
              onChange={(event) => setRoomTypeFilter(event.target.value)}
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
            >
              <option value="">All Types</option>
              {roomTypes.map((type) => (
                <option key={type.id} value={type.id}>
                  {type.name}
                </option>
              ))}
            </select>

            <select
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value)}
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
            >
              <option value="">All Statuses</option>
              {ROOM_STATUSES.map((status) => (
                <option key={status} value={status}>
                  {getRoomStatusLabel(status)}
                </option>
              ))}
            </select>

            <div className="flex gap-2">
              <input
                type="number"
                value={floorFilter}
                onChange={(event) => setFloorFilter(event.target.value)}
                placeholder="Floor"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
              <button
                type="submit"
                className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800"
              >
                Search
              </button>
            </div>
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
                  <th className="px-4 py-3">Room</th>
                  <th className="px-4 py-3">Photo</th>
                  <th className="px-4 py-3">Type</th>
                  <th className="px-4 py-3">Floor</th>
                  <th className="px-4 py-3">Capacity</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {loading ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-8 text-center text-slate-500">
                      Loading rooms...
                    </td>
                  </tr>
                ) : rooms.length ? (
                  rooms.map((room) => (
                    <tr key={room.id} className="hover:bg-slate-50">
                      <td className="px-4 py-3">
                        <p className="font-semibold text-slate-900">{room.roomNumber}</p>
                        <p className="text-xs text-slate-500">ID: {room.id}</p>
                      </td>
                      <td className="px-4 py-3">
                        <div className="h-14 w-20 overflow-hidden rounded-lg border border-slate-200 bg-slate-100">
                          {room.imageUrl ? (
                            <img
                              src={room.imageUrl}
                              alt=""
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <div className="flex h-full w-full items-center justify-center text-xs text-slate-400">
                              No photo
                            </div>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-slate-600">{room.roomTypeName}</td>
                      <td className="px-4 py-3 text-slate-600">
                        {room.floorNo === null || room.floorNo === undefined ? '-' : room.floorNo}
                      </td>
                      <td className="px-4 py-3 text-slate-600">{room.capacity}</td>
                      <td className="px-4 py-3">
                        <div className="space-y-2">
                          <span
                            className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${getRoomStatusBadgeClass(
                              room.status,
                            )}`}
                          >
                            {getRoomStatusLabel(room.status)}
                          </span>

                          {canUpdateRoomStatus ? (
                            <select
                              value={room.status}
                              onChange={(event) => handleStatusChange(room, event.target.value)}
                              className="block w-full rounded-lg border border-slate-300 px-2 py-1 text-xs"
                              disabled={statusUpdatingRoomId === room.id}
                            >
                              {ROOM_STATUSES.map((status) => (
                                <option key={status} value={status}>
                                  {getRoomStatusLabel(status)}
                                </option>
                              ))}
                            </select>
                          ) : null}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap gap-2">
                          <Link
                            to={`/rooms/${room.id}`}
                            className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                          >
                            <Eye size={12} />
                            View
                          </Link>
                          {canManageRooms ? (
                            <button
                              type="button"
                              onClick={() => openEditModal(room)}
                              className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                            >
                              <Pencil size={12} />
                              Edit
                            </button>
                          ) : null}
                          {canManageRooms ? (
                            <button
                              type="button"
                              onClick={() => handleDelete(room.id)}
                              className="inline-flex items-center gap-1 rounded-md border border-rose-200 px-2 py-1 text-xs font-semibold text-rose-600 hover:bg-rose-50"
                            >
                              <Trash2 size={12} />
                              Delete
                            </button>
                          ) : null}
                        </div>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={7} className="px-4 py-10 text-center">
                      <div className="mx-auto flex max-w-sm flex-col items-center gap-2 text-slate-500">
                        <BedDouble size={20} />
                        <p className="text-sm">No rooms found for the selected filters.</p>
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
                onClick={() => loadRooms(pagination.page - 1)}
                className="rounded-lg border border-slate-200 px-3 py-1.5 font-semibold text-slate-600 hover:bg-slate-100 disabled:opacity-50"
              >
                Previous
              </button>
              <button
                type="button"
                disabled={pagination.page >= pagination.totalPages || loading}
                onClick={() => loadRooms(pagination.page + 1)}
                className="rounded-lg border border-slate-200 px-3 py-1.5 font-semibold text-slate-600 hover:bg-slate-100 disabled:opacity-50"
              >
                Next
              </button>
            </div>
          </div>
        </section>
      </main>

      <RoomFormModal
        isOpen={isRoomModalOpen}
        onClose={closeModal}
        onSubmit={handleRoomSubmit}
        onCreateRoomType={handleRoomTypeCreate}
        canCreateRoomType={canCreateRoomType}
        roomTypes={roomTypes}
        initialValues={editingRoom}
        submitting={savingRoom}
      />
    </>
  )
}

export default RoomsPage
