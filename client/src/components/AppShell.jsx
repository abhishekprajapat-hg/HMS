import {
  Activity,
  BedDouble,
  BriefcaseBusiness,
  CalendarDays,
  ClipboardList,
  CreditCard,
  DatabaseBackup,
  DoorOpen,
  Hotel,
  LayoutDashboard,
  LogOut,
  Settings,
  UserRound,
} from 'lucide-react'
import { useMemo } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { ROLES } from '../config/roles'
import { useAuth } from '../hooks/useAuth'

const NAV_ITEMS = [
  {
    to: '/dashboard/admin',
    label: 'Dashboard',
    icon: <LayoutDashboard size={16} />,
    roles: [ROLES.ADMIN],
  },
  {
    to: '/dashboard/manager',
    label: 'Dashboard',
    icon: <BriefcaseBusiness size={16} />,
    roles: [ROLES.MANAGER],
  },
  {
    to: '/dashboard/receptionist',
    label: 'Dashboard',
    icon: <Hotel size={16} />,
    roles: [ROLES.RECEPTIONIST],
  },
  {
    to: '/dashboard/housekeeping',
    label: 'Dashboard',
    icon: <BedDouble size={16} />,
    roles: [ROLES.HOUSEKEEPING],
  },
  {
    to: '/dashboard/customer',
    label: 'Dashboard',
    icon: <UserRound size={16} />,
    roles: [ROLES.CUSTOMER],
  },
  {
    to: '/guests',
    label: 'Guest CRM',
    icon: <ClipboardList size={16} />,
    roles: [ROLES.ADMIN, ROLES.MANAGER, ROLES.RECEPTIONIST],
  },
  {
    to: '/bookings',
    label: 'Bookings',
    icon: <CalendarDays size={16} />,
    roles: [ROLES.ADMIN, ROLES.MANAGER, ROLES.RECEPTIONIST],
  },
  {
    to: '/payments',
    label: 'Payments',
    icon: <CreditCard size={16} />,
    roles: [ROLES.ADMIN, ROLES.MANAGER, ROLES.RECEPTIONIST],
  },
  {
    to: '/backups',
    label: 'Backups',
    icon: <DatabaseBackup size={16} />,
    roles: [ROLES.ADMIN],
  },
  {
    to: '/rooms',
    label: 'Rooms',
    icon: <DoorOpen size={16} />,
    roles: [ROLES.ADMIN, ROLES.MANAGER, ROLES.RECEPTIONIST, ROLES.HOUSEKEEPING],
  },
  {
    to: '/housekeeping',
    label: 'Housekeeping',
    icon: <BedDouble size={16} />,
    roles: [ROLES.ADMIN, ROLES.MANAGER, ROLES.RECEPTIONIST, ROLES.HOUSEKEEPING],
  },
  {
    to: '/maintenance',
    label: 'Maintenance',
    icon: <Settings size={16} />,
    roles: [ROLES.ADMIN, ROLES.MANAGER, ROLES.RECEPTIONIST, ROLES.HOUSEKEEPING],
  },
]

function getPageTitle(pathname, fallbackTitle) {
  if (pathname === '/guests/new') {
    return 'Add Guest'
  }
  if (/^\/guests\/[^/]+\/edit\/?$/.test(pathname)) {
    return 'Edit Guest'
  }
  if (/^\/guests\/[^/]+\/?$/.test(pathname)) {
    return 'Guest Profile'
  }
  if (pathname.startsWith('/guests')) {
    return 'Guest CRM'
  }
  if (pathname === '/bookings/new') {
    return 'Create Booking'
  }
  if (/^\/bookings\/[^/]+\/payments\/?$/.test(pathname)) {
    return 'Booking Payments'
  }
  if (/^\/bookings\/[^/]+\/invoice\/?$/.test(pathname)) {
    return 'Invoice'
  }
  if (/^\/bookings\/[^/]+\/?$/.test(pathname)) {
    return 'Booking Detail'
  }
  if (pathname.startsWith('/bookings')) {
    return 'Bookings & Payments'
  }
  if (pathname.startsWith('/payments')) {
    return 'Payments'
  }
  if (pathname.startsWith('/backups')) {
    return 'Backups'
  }
  if (/^\/rooms\/[^/]+\/?$/.test(pathname)) {
    return 'Room Detail'
  }
  if (pathname.startsWith('/rooms')) {
    return 'Rooms'
  }
  if (pathname.startsWith('/housekeeping')) {
    return 'Housekeeping'
  }
  if (pathname.startsWith('/maintenance')) {
    return 'Maintenance'
  }
  if (pathname.startsWith('/dashboard')) {
    return fallbackTitle
  }
  return 'Hotel CRM'
}

function AppShell() {
  const { user, logout, getDashboardPath } = useAuth()
  const location = useLocation()

  const allowedNavItems = useMemo(() => {
    return NAV_ITEMS.filter((item) => item.roles.includes(user?.role))
  }, [user?.role])

  const dashboardPath = getDashboardPath(user?.role)
  const currentPageTitle = getPageTitle(location.pathname, 'Dashboard')
  const roleLabel = String(user?.role || 'User').replace('_', ' ')

  return (
    <div className="app-shell min-h-screen text-slate-800">
      <div className="app-shell__mesh" aria-hidden="true" />
      <div className="relative flex min-h-screen">
        <aside className="app-sidebar hidden w-64 shrink-0 p-5 lg:flex lg:flex-col">
          <Link to={dashboardPath} className="app-brand mb-6 flex items-center gap-3">
            <div className="app-brand__mark rounded-xl p-2">
              <Hotel size={20} />
            </div>
            <div>
              <p className="text-sm font-medium text-slate-500">Hotel CRM</p>
              <h1 className="text-lg font-bold text-slate-900">Hotel OS</h1>
            </div>
          </Link>

          <div className="app-sidebar__signal mb-6 flex items-center gap-2">
            <Activity size={14} />
            <span>Live operations</span>
          </div>

          <nav className="space-y-2">
            {allowedNavItems.map((item) => (
              <NavLink
                key={`${item.to}-${item.label}`}
                to={item.to}
                className={({ isActive }) =>
                  `app-nav-item flex w-full items-center gap-2 rounded-xl px-3 py-2 text-sm font-medium ${
                    isActive ? 'app-nav-item--active' : 'text-slate-600'
                  }`
                }
              >
                {item.icon}
                {item.label}
              </NavLink>
            ))}

          </nav>

          <div className="mt-auto pt-8">
            <div className="app-user-card mb-3">
              <span className="app-user-card__avatar">
                {String(user?.fullName || user?.email || 'U').charAt(0).toUpperCase()}
              </span>
              <div>
                <p>{user?.fullName || 'User'}</p>
                <span>{roleLabel}</span>
              </div>
            </div>
            <button
              type="button"
              onClick={logout}
              className="app-logout flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-700"
            >
              <LogOut size={16} />
              Logout
            </button>
          </div>
        </aside>

        <div className="flex w-full flex-1 flex-col">
          <header className="app-header px-4 py-4 md:px-6">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="app-header__eyebrow">HMS operations desk</p>
                <h2 className="text-xl font-bold text-slate-900">{currentPageTitle}</h2>
                <p className="text-sm text-slate-500">
                  Welcome back, {user?.fullName || 'User'} ({user?.email || '-'})
                </p>
              </div>
              <div className="flex items-center gap-2">
                <span className="app-header__pill hidden sm:inline-flex">{roleLabel}</span>
                <Link
                  to={dashboardPath}
                  className="app-header__action rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-700"
                >
                  Dashboard
                </Link>
                <button
                  type="button"
                  onClick={logout}
                  className="app-header__action app-header__action--solid rounded-lg px-3 py-2 text-sm font-semibold lg:hidden"
                >
                  Logout
                </button>
              </div>
            </div>

            <nav className="app-mobile-nav mt-4 lg:hidden" aria-label="Module navigation">
              {allowedNavItems.map((item) => (
                <NavLink
                  key={`mobile-${item.to}-${item.label}`}
                  to={item.to}
                  className={({ isActive }) =>
                    `app-mobile-nav__item ${isActive ? 'app-mobile-nav__item--active' : ''}`
                  }
                >
                  {item.icon}
                  <span>{item.label}</span>
                </NavLink>
              ))}
            </nav>
          </header>

          <Outlet />
        </div>
      </div>
    </div>
  )
}

export default AppShell
