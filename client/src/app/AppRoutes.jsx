import {
  BedDouble,
  BriefcaseBusiness,
  Hotel,
  UserRound,
} from 'lucide-react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import AppShell from '../components/AppShell'
import DashboardRedirect from '../components/DashboardRedirect'
import ProtectedRoute from '../components/ProtectedRoute'
import { AuthProvider } from '../context/AuthContext'
import { useAuth } from '../hooks/useAuth'
import { ROLES } from '../config/roles'
import AdminDashboardPage from '../pages/AdminDashboardPage'
import AddGuestPage from '../pages/AddGuestPage'
import BackupPage from '../pages/BackupPage'
import BookingDetailPage from '../pages/BookingDetailPage'
import BookingPaymentsPage from '../pages/BookingPaymentsPage'
import BookingsPage from '../pages/BookingsPage'
import CreateBookingPage from '../pages/CreateBookingPage'
import EditGuestPage from '../pages/EditGuestPage'
import GuestListPage from '../pages/GuestListPage'
import GuestProfilePage from '../pages/GuestProfilePage'
import HousekeepingDashboardPage from '../pages/HousekeepingDashboardPage'
import InvoicePage from '../pages/InvoicePage'
import LoginPage from '../pages/LoginPage'
import MaintenancePage from '../pages/MaintenancePage'
import PaymentsPage from '../pages/PaymentsPage'
import RoleDashboardPage from '../pages/RoleDashboardPage'
import RoomDetailPage from '../pages/RoomDetailPage'
import RoomsPage from '../pages/RoomsPage'
import UnauthorizedPage from '../pages/UnauthorizedPage'

function PublicOnlyRoute({ children }) {
  const { isAuthenticated, user, getDashboardPath, initializing } = useAuth()

  if (initializing) {
    return <main className="center-message">Checking your session...</main>
  }

  if (isAuthenticated) {
    return <Navigate to={getDashboardPath(user.role)} replace />
  }

  return children
}

function AppRoutes() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route
            path="/"
            element={
              <PublicOnlyRoute>
                <LoginPage />
              </PublicOnlyRoute>
            }
          />
          <Route
            path="/login"
            element={
              <PublicOnlyRoute>
                <LoginPage />
              </PublicOnlyRoute>
            }
          />

          <Route
            path="/dashboard"
            element={
              <ProtectedRoute>
                <DashboardRedirect />
              </ProtectedRoute>
            }
          />

          <Route
            element={
              <ProtectedRoute
                allowedRoles={[
                  ROLES.ADMIN,
                  ROLES.MANAGER,
                  ROLES.RECEPTIONIST,
                  ROLES.HOUSEKEEPING,
                  ROLES.CUSTOMER,
                ]}
              >
                <AppShell />
              </ProtectedRoute>
            }
          >
            <Route
              path="dashboard/admin"
              element={
                <ProtectedRoute allowedRoles={[ROLES.ADMIN]}>
                  <AdminDashboardPage />
                </ProtectedRoute>
              }
            />

            <Route
              path="dashboard/manager"
              element={
                <ProtectedRoute allowedRoles={[ROLES.MANAGER]}>
                  <RoleDashboardPage
                    role="manager"
                    title="Manager Dashboard"
                    icon={<BriefcaseBusiness size={20} />}
                  />
                </ProtectedRoute>
              }
            />

            <Route
              path="dashboard/receptionist"
              element={
                <ProtectedRoute allowedRoles={[ROLES.RECEPTIONIST]}>
                  <RoleDashboardPage
                    role="receptionist"
                    title="Receptionist Dashboard"
                    icon={<Hotel size={20} />}
                  />
                </ProtectedRoute>
              }
            />

            <Route
              path="dashboard/housekeeping"
              element={
                <ProtectedRoute allowedRoles={[ROLES.HOUSEKEEPING]}>
                  <RoleDashboardPage
                    role="housekeeping"
                    title="Housekeeping Dashboard"
                    icon={<BedDouble size={20} />}
                  />
                </ProtectedRoute>
              }
            />

            <Route
              path="dashboard/customer"
              element={
                <ProtectedRoute allowedRoles={[ROLES.CUSTOMER]}>
                  <RoleDashboardPage
                    role="customer"
                    title="Customer Dashboard"
                    icon={<UserRound size={20} />}
                  />
                </ProtectedRoute>
              }
            />

            <Route
              path="guests"
              element={
                <ProtectedRoute
                  allowedRoles={[ROLES.ADMIN, ROLES.MANAGER, ROLES.RECEPTIONIST]}
                >
                  <GuestListPage />
                </ProtectedRoute>
              }
            />

            <Route
              path="guests/new"
              element={
                <ProtectedRoute
                  allowedRoles={[ROLES.ADMIN, ROLES.MANAGER, ROLES.RECEPTIONIST]}
                >
                  <AddGuestPage />
                </ProtectedRoute>
              }
            />

            <Route
              path="guests/:guestId"
              element={
                <ProtectedRoute
                  allowedRoles={[ROLES.ADMIN, ROLES.MANAGER, ROLES.RECEPTIONIST]}
                >
                  <GuestProfilePage />
                </ProtectedRoute>
              }
            />

            <Route
              path="guests/:guestId/edit"
              element={
                <ProtectedRoute
                  allowedRoles={[ROLES.ADMIN, ROLES.MANAGER, ROLES.RECEPTIONIST]}
                >
                  <EditGuestPage />
                </ProtectedRoute>
              }
            />

            <Route
              path="rooms"
              element={
                <ProtectedRoute
                  allowedRoles={[
                    ROLES.ADMIN,
                    ROLES.MANAGER,
                    ROLES.RECEPTIONIST,
                    ROLES.HOUSEKEEPING,
                  ]}
                >
                  <RoomsPage />
                </ProtectedRoute>
              }
            />

            <Route
              path="rooms/:roomId"
              element={
                <ProtectedRoute
                  allowedRoles={[
                    ROLES.ADMIN,
                    ROLES.MANAGER,
                    ROLES.RECEPTIONIST,
                    ROLES.HOUSEKEEPING,
                  ]}
                >
                  <RoomDetailPage />
                </ProtectedRoute>
              }
            />

            <Route
              path="bookings"
              element={
                <ProtectedRoute
                  allowedRoles={[ROLES.ADMIN, ROLES.MANAGER, ROLES.RECEPTIONIST]}
                >
                  <BookingsPage />
                </ProtectedRoute>
              }
            />

            <Route
              path="payments"
              element={
                <ProtectedRoute
                  allowedRoles={[ROLES.ADMIN, ROLES.MANAGER, ROLES.RECEPTIONIST]}
                >
                  <PaymentsPage />
                </ProtectedRoute>
              }
            />

            <Route
              path="backups"
              element={
                <ProtectedRoute allowedRoles={[ROLES.ADMIN]}>
                  <BackupPage />
                </ProtectedRoute>
              }
            />

            <Route
              path="bookings/new"
              element={
                <ProtectedRoute
                  allowedRoles={[ROLES.ADMIN, ROLES.MANAGER, ROLES.RECEPTIONIST]}
                >
                  <CreateBookingPage />
                </ProtectedRoute>
              }
            />

            <Route
              path="bookings/:bookingId"
              element={
                <ProtectedRoute
                  allowedRoles={[ROLES.ADMIN, ROLES.MANAGER, ROLES.RECEPTIONIST]}
                >
                  <BookingDetailPage />
                </ProtectedRoute>
              }
            />

            <Route
              path="bookings/:bookingId/payments"
              element={
                <ProtectedRoute
                  allowedRoles={[ROLES.ADMIN, ROLES.MANAGER, ROLES.RECEPTIONIST]}
                >
                  <BookingPaymentsPage />
                </ProtectedRoute>
              }
            />

            <Route
              path="bookings/:bookingId/invoice"
              element={
                <ProtectedRoute
                  allowedRoles={[ROLES.ADMIN, ROLES.MANAGER, ROLES.RECEPTIONIST]}
                >
                  <InvoicePage />
                </ProtectedRoute>
              }
            />

            <Route
              path="housekeeping"
              element={
                <ProtectedRoute
                  allowedRoles={[
                    ROLES.ADMIN,
                    ROLES.MANAGER,
                    ROLES.HOUSEKEEPING,
                    ROLES.RECEPTIONIST,
                  ]}
                >
                  <HousekeepingDashboardPage />
                </ProtectedRoute>
              }
            />

            <Route
              path="maintenance"
              element={
                <ProtectedRoute
                  allowedRoles={[
                    ROLES.ADMIN,
                    ROLES.MANAGER,
                    ROLES.HOUSEKEEPING,
                    ROLES.RECEPTIONIST,
                  ]}
                >
                  <MaintenancePage />
                </ProtectedRoute>
              }
            />
          </Route>

          <Route path="/unauthorized" element={<UnauthorizedPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  )
}

export default AppRoutes
