import { useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import {
  Bell,
  Bookmark,
  Calendar,
  Compass,
  Home,
  LayoutDashboard,
  LogOut,
  MapPin,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  Settings,
  ShieldAlert,
  ShieldCheck,
  User,
  Users,
  X,
} from 'lucide-react';
import { logoutThunk } from '../../store/slices/authSlice.js';
import { clearNotifications } from '../../store/slices/notificationSlice.js';
import { Avatar, BackButton, BrandLogo, ConfirmModal, Tooltip } from '../common/UI.jsx';
import { cn } from '../../utils/formatters.js';

export default function DashboardLayout() {
  const { user } = useSelector((state) => state.auth);
  const { unreadCount } = useSelector((state) => state.notifications);
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(() => {
    if (typeof window === 'undefined') return false;
    return window.localStorage.getItem('hh_sidebar_collapsed') === 'true';
  });
  const [searchTerm, setSearchTerm] = useState('');
  const [signOutOpen, setSignOutOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  const toggleCollapsed = () => {
    setCollapsed((prev) => {
      const next = !prev;
      if (typeof window !== 'undefined') {
        window.localStorage.setItem('hh_sidebar_collapsed', String(next));
      }
      return next;
    });
  };

  const handleLogout = async () => {
    setSigningOut(true);
    try {
      await dispatch(logoutThunk());
      dispatch(clearNotifications());
      setSignOutOpen(false);
      navigate('/');
    } finally {
      setSigningOut(false);
    }
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    if (searchTerm.trim()) {
      navigate(`/search?q=${encodeURIComponent(searchTerm.trim())}`);
    }
  };

  const navItems = [
    { to: '/dashboard', label: 'Overview', icon: LayoutDashboard },
    { to: '/feed', label: 'Home Feed', icon: Home },
    { to: '/discover', label: 'Discover', icon: Compass },
    { to: '/my-communities', label: 'My Communities', icon: Users },
    { to: '/events', label: 'Events', icon: Calendar },
    { to: '/saved', label: 'Saved Posts', icon: Bookmark },
    { to: '/notifications', label: 'Notifications', icon: Bell, badge: unreadCount },
    { to: '/profile', label: 'Profile', icon: User },
    { to: '/settings', label: 'Settings', icon: Settings },
  ];

  const roleLinks = [];
  if (['MODERATOR', 'COMMUNITY_ADMIN', 'SUPER_ADMIN'].includes(user?.role)) {
    roleLinks.push({ to: '/moderator', label: 'Moderation', icon: ShieldAlert });
  }
  if (user?.role === 'SUPER_ADMIN') {
    roleLinks.push({ to: '/admin', label: 'Super Admin', icon: ShieldCheck });
  }

  const isHomeDashboard = location.pathname === '/dashboard';

  const renderSidebar = ({ isRail = false, isMobileDrawer = false }) => (
    <div className="flex flex-col h-full">
      {/* Sidebar header */}
      <div
        className={cn(
          'h-16 flex items-center border-b border-border shrink-0',
          isRail ? 'justify-center gap-1 px-2' : 'justify-between px-4'
        )}
      >
        {isRail ? (
          <>
            <Tooltip content="Hometown Hub Home" position="right">
              <Link
                to="/dashboard"
                aria-label="Hometown Hub Home"
                className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-800 to-emerald-600 text-white shadow-sm hover:scale-105 transition-transform shrink-0"
              >
                <MapPin className="h-4 w-4" />
              </Link>
            </Tooltip>
            <Tooltip content="Expand sidebar" position="right">
              <button
                type="button"
                onClick={toggleCollapsed}
                aria-label="Expand sidebar"
                className="p-1.5 rounded-lg text-fg-muted hover:text-fg hover:bg-surface-muted cursor-pointer transition-colors shrink-0"
              >
                <PanelLeftOpen className="h-4 w-4" />
              </button>
            </Tooltip>
          </>
        ) : (
          <>
            <BrandLogo size="sm" />
            {isMobileDrawer ? (
              <Tooltip content="Close navigation menu" position="left">
                <button
                  type="button"
                  onClick={() => setMobileOpen(false)}
                  aria-label="Close menu"
                  className="p-1.5 rounded-lg text-fg-muted hover:text-fg hover:bg-surface-muted cursor-pointer"
                >
                  <X className="h-5 w-5" />
                </button>
              </Tooltip>
            ) : (
              <Tooltip content="Collapse sidebar" position="right">
                <button
                  type="button"
                  onClick={toggleCollapsed}
                  aria-label="Collapse sidebar"
                  className="hidden lg:inline-flex p-1.5 rounded-lg text-fg-muted hover:text-fg hover:bg-surface-muted cursor-pointer transition-colors"
                >
                  <PanelLeftClose className="h-4 w-4" />
                </button>
              </Tooltip>
            )}
          </>
        )}
      </div>

      {/* Navigation items */}
      <nav
        className={cn(
          'flex-1 p-2.5 space-y-1',
          isRail ? 'overflow-visible flex flex-col items-center' : 'overflow-y-auto'
        )}
      >
        {navItems.map(({ to, label, icon: NavIcon, badge }) => {
          const linkEl = (
            <NavLink
              key={to}
              to={to}
              onClick={() => setMobileOpen(false)}
              className={({ isActive }) =>
                cn(
                  'relative flex items-center rounded-xl text-sm font-medium transition-colors',
                  isRail ? 'h-10 w-10 justify-center' : 'justify-between px-3.5 py-2.5 w-full',
                  isActive
                    ? 'bg-emerald-800 text-white dark:bg-emerald-700'
                    : 'text-fg-muted hover:bg-surface-muted hover:text-fg'
                )
              }
            >
              <span className={cn('flex items-center', isRail ? 'justify-center' : 'gap-3')}>
                <NavIcon className="h-4 w-4 shrink-0" />
                {!isRail && <span className="truncate">{label}</span>}
              </span>
              {badge > 0 &&
                (isRail ? (
                  <span className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-orange-500 ring-2 ring-surface" />
                ) : (
                  <span className="rounded-full bg-orange-600 px-1.5 py-0.5 text-[10px] font-bold text-white">
                    {badge > 99 ? '99+' : badge}
                  </span>
                ))}
            </NavLink>
          );

          return isRail ? (
            <Tooltip key={to} content={badge > 0 ? `${label} (${badge})` : label} position="right">
              {linkEl}
            </Tooltip>
          ) : (
            linkEl
          );
        })}

        {roleLinks.length > 0 && (
          <div className={cn('pt-3 mt-3 border-t border-border space-y-1', isRail ? 'w-full flex flex-col items-center' : 'w-full')}>
            {!isRail && (
              <p className="px-3.5 text-[11px] font-semibold uppercase tracking-wider text-fg-muted mb-1.5">
                Management
              </p>
            )}
            {roleLinks.map(({ to, label, icon: RoleIcon }) => {
              const linkEl = (
                <NavLink
                  key={to}
                  to={to}
                  onClick={() => setMobileOpen(false)}
                  className={({ isActive }) =>
                    cn(
                      'flex items-center rounded-xl text-sm font-medium transition-colors',
                      isRail ? 'h-10 w-10 justify-center' : 'gap-3 px-3.5 py-2.5 w-full',
                      isActive
                        ? 'bg-orange-600 text-white'
                        : 'text-fg-muted hover:bg-surface-muted hover:text-fg'
                    )
                  }
                >
                  <RoleIcon className="h-4 w-4 shrink-0" />
                  {!isRail && <span className="truncate">{label}</span>}
                </NavLink>
              );

              return isRail ? (
                <Tooltip key={to} content={label} position="right">
                  {linkEl}
                </Tooltip>
              ) : (
                linkEl
              );
            })}
          </div>
        )}
      </nav>

      {/* Sidebar footer */}
      <div className={cn('p-2.5 border-t border-border space-y-2 shrink-0', isRail && 'flex flex-col items-center')}>
        {isRail ? (
          <Tooltip content={`${user?.fullName || 'Profile'} (${user?.role?.replace('_', ' ') || ''})`} position="right">
            <Link to="/profile" className="rounded-full p-0.5 hover:ring-2 hover:ring-emerald-500 transition-all">
              <Avatar src={user?.profileImage?.url} name={user?.fullName} size="sm" />
            </Link>
          </Tooltip>
        ) : (
          <Link
            to="/profile"
            onClick={() => setMobileOpen(false)}
            className="flex items-center gap-2.5 rounded-xl p-2 hover:bg-surface-muted transition-colors"
          >
            <Avatar src={user?.profileImage?.url} name={user?.fullName} size="sm" />
            <div className="min-w-0">
              <p className="text-xs font-semibold text-fg truncate">{user?.fullName}</p>
              <p className="text-[11px] text-fg-muted truncate">
                {user?.role?.replace('_', ' ')}
              </p>
            </div>
          </Link>
        )}

        {isRail ? (
          <Tooltip content="Sign out of your account" position="right">
            <button
              type="button"
              onClick={() => setSignOutOpen(true)}
              aria-label="Log out"
              className="flex h-10 w-10 items-center justify-center rounded-xl text-xs font-medium text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors cursor-pointer"
            >
              <LogOut className="h-4 w-4 shrink-0" />
            </button>
          </Tooltip>
        ) : (
          <button
            type="button"
            onClick={() => setSignOutOpen(true)}
            aria-label="Log out"
            className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors cursor-pointer"
          >
            <LogOut className="h-4 w-4 shrink-0" />
            <span>Log out</span>
          </button>
        )}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-bg text-fg">
      {/* Desktop / Laptop collapsible sidebar */}
      <aside
        className={cn(
          'hidden lg:block shrink-0 border-r border-border bg-surface sticky top-0 h-screen z-30 transition-all duration-200 ease-in-out',
          collapsed ? 'w-20' : 'w-64'
        )}
      >
        {renderSidebar({ isRail: collapsed, isMobileDrawer: false })}
      </aside>

      {/* Mobile & Tablet slide-over drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/45 backdrop-blur-[2px]"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative w-64 max-w-[82vw] bg-surface h-full shadow-2xl z-10">
            {renderSidebar({ isRail: false, isMobileDrawer: true })}
          </aside>
        </div>
      )}

      {/* Main area */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 h-16 border-b border-border bg-surface/90 backdrop-blur-md px-3 sm:px-5 lg:px-6 flex items-center gap-2 sm:gap-3">
          <Tooltip content="Open navigation menu" position="bottom">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 rounded-xl border border-border bg-surface cursor-pointer shrink-0"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>
          </Tooltip>

          <form onSubmit={handleSearchSubmit} className="relative flex-1 min-w-0 max-w-2xl">
            <Search className="h-4 w-4 text-fg-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search hometowns, posts, events..."
              className="input-field !pl-9 !py-2 !text-xs sm:!text-sm !bg-surface-muted/60"
            />
          </form>
        </header>

        <main className="flex-1 p-3 sm:p-5 lg:p-6 pb-24 sm:pb-10 max-w-7xl w-full mx-auto min-w-0">
          {!isHomeDashboard && (
            <div className="mb-4">
              <BackButton fallback="/dashboard" />
            </div>
          )}
          <Outlet />
        </main>
      </div>

      <ConfirmModal
        open={signOutOpen}
        onClose={() => setSignOutOpen(false)}
        onConfirm={handleLogout}
        loading={signingOut}
        danger
        icon={LogOut}
        title="Sign out of Hometown Hub?"
        description="You’ll need to sign back in to access your hometown feed, events, and notifications."
        confirmLabel="Sign Out"
        cancelLabel="Stay Signed In"
      />
    </div>
  );
}
