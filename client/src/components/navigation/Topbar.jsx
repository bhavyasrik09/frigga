import { useEffect, useRef, useState } from 'react';
import { Bell, LogOut, Menu, Moon, Plus, Search, Sun } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import useAuth from '../../hooks/useAuth';
import useTheme from '../../hooks/useTheme';
import useToast from '../../hooks/useToast';
import { activityService } from '../../services/activityService';
import { ROLE_META } from '../../utils/constants';
import Avatar from '../ui/Avatar';
import Button from '../ui/Button';

/**
 * Sticky top navigation bar with live search, theme toggle, recent-activity notifications,
 * quick task creation, user chip, and sign out.
 */
export default function Topbar({ title, onOpenMenu, onOpenQuickCreate }) {
  const { user, logout } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const toast = useToast();
  const navigate = useNavigate();

  const [quickQuery, setQuickQuery] = useState('');
  const [notifOpen, setNotifOpen] = useState(false);
  const [recentEvents, setRecentEvents] = useState([]);
  const [loadingEvents, setLoadingEvents] = useState(false);
  const notifRef = useRef(null);

  const roleLabel = ROLE_META[user?.role]?.label || user?.role || 'Developer';

  useEffect(() => {
    if (!notifOpen) return undefined;
    const handleOutside = (event) => {
      if (notifRef.current && !notifRef.current.contains(event.target)) {
        setNotifOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [notifOpen]);

  const handleToggleNotifications = async () => {
    const nextOpen = !notifOpen;
    setNotifOpen(nextOpen);
    if (nextOpen) {
      setLoadingEvents(true);
      try {
        const data = await activityService.getWorkspaceActivities({ page: 1, limit: 5 });
        setRecentEvents(data.activities || []);
      } catch {
        setRecentEvents([]);
      } finally {
        setLoadingEvents(false);
      }
    }
  };

  const handleQuickSearch = (event) => {
    event.preventDefault();
    const trimmed = quickQuery.trim();
    navigate(trimmed ? `/tasks?search=${encodeURIComponent(trimmed)}` : '/tasks');
  };

  const handleLogout = () => {
    logout();
    toast.info('Signed out successfully.');
    navigate('/login', { replace: true });
  };

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-slate-200 bg-white/95 px-4 backdrop-blur-sm sm:px-6 lg:px-8 dark:border-slate-800 dark:bg-slate-900/95">
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          onClick={onOpenMenu}
          aria-label="Open navigation menu"
          className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900 lg:hidden dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700 cursor-pointer"
        >
          <Menu className="h-5 w-5" />
        </button>

        <h1 className="truncate text-lg font-semibold text-slate-900 dark:text-slate-100">
          {title}
        </h1>
      </div>

      <div className="flex items-center gap-2 sm:gap-2.5">
        <form onSubmit={handleQuickSearch} className="relative hidden md:block w-52 lg:w-64">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <input
            type="search"
            value={quickQuery}
            onChange={(e) => setQuickQuery(e.target.value)}
            placeholder="Search issues (Enter)..."
            aria-label="Search issues"
            className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50 pl-9 pr-3 text-sm text-slate-700 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:bg-slate-900"
          />
        </form>

        <Button
          size="sm"
          leftIcon={Plus}
          onClick={onOpenQuickCreate}
          className="hidden sm:inline-flex"
        >
          New Task
        </Button>

        <button
          type="button"
          onClick={toggleTheme}
          title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
          aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
          className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700 dark:hover:text-white cursor-pointer"
        >
          {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
        </button>

        <div className="relative" ref={notifRef}>
          <button
            type="button"
            onClick={handleToggleNotifications}
            aria-label="Recent activity notifications"
            aria-expanded={notifOpen}
            className="relative inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700 cursor-pointer"
          >
            <Bell className="h-4 w-4" />
          </button>

          {notifOpen && (
            <div className="absolute right-0 mt-2 w-80 max-w-[calc(100vw-2rem)] rounded-xl border border-slate-200 bg-white p-3 shadow-xl dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center justify-between border-b border-slate-100 pb-2 dark:border-slate-800">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Recent Activity
                </p>
                <Link
                  to="/activity"
                  onClick={() => setNotifOpen(false)}
                  className="text-xs font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
                >
                  View all
                </Link>
              </div>
              <div className="mt-2 max-h-64 space-y-2 overflow-y-auto">
                {loadingEvents ? (
                  <p className="py-4 text-center text-xs text-slate-400">Loading events...</p>
                ) : recentEvents.length === 0 ? (
                  <p className="py-4 text-center text-xs text-slate-400">No recent events.</p>
                ) : (
                  recentEvents.map((evt) => (
                    <Link
                      key={evt._id}
                      to={evt.task?._id ? `/tasks/${evt.task._id}` : '/activity'}
                      onClick={() => setNotifOpen(false)}
                      className="block rounded-lg p-2 text-xs transition-colors hover:bg-slate-50 dark:hover:bg-slate-800"
                    >
                      <p className="text-slate-700 dark:text-slate-200">
                        <span className="font-semibold">{evt.user?.name || 'User'}</span> —{' '}
                        {evt.description}
                      </p>
                      <p className="mt-0.5 text-[11px] text-slate-400">
                        {new Date(evt.createdAt).toLocaleString()}
                      </p>
                    </Link>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        <Link
          to="/profile"
          className="flex items-center gap-2.5 rounded-full border border-slate-200 bg-white py-1 pl-1.5 pr-3 transition-colors hover:border-indigo-200 hover:bg-indigo-50/40 dark:border-slate-700 dark:bg-slate-800 dark:hover:border-indigo-700 dark:hover:bg-slate-700/70"
        >
          <Avatar initials="" name={user?.name || ''} size="xs" />
          <div className="hidden sm:block text-left leading-tight">
            <p className="text-xs font-semibold text-slate-800 dark:text-slate-100">
              {user?.name || 'User'}
            </p>
            <p className="text-[10px] text-slate-400 dark:text-slate-400">{roleLabel}</p>
          </div>
        </Link>

        <button
          type="button"
          onClick={handleLogout}
          title="Sign Out"
          aria-label="Sign Out"
          className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:border-rose-800 dark:hover:bg-rose-950/60 dark:hover:text-rose-400 cursor-pointer"
        >
          <LogOut className="h-4 w-4" />
        </button>
      </div>
    </header>
  );
}
