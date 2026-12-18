import { CheckCircle2, Layers3, Moon, Sun } from 'lucide-react';
import { Link, Outlet } from 'react-router-dom';
import useTheme from '../hooks/useTheme';

const HIGHLIGHTS = [
  'Track tasks, sprints, and reproducible bug reports in one hub',
  'Collaborate via threaded issue comments and live activity logs',
  'Role-aware workflows built for modern engineering teams',
];

/**
 * Split SaaS layout for Login and Register pages.
 */
export default function AuthLayout() {
  const { isDark, toggleTheme } = useTheme();

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 lg:grid lg:grid-cols-2">
      <div className="hidden flex-col justify-between bg-gradient-to-br from-indigo-700 via-indigo-600 to-violet-700 p-10 text-white lg:flex">
        <Link to="/dashboard" className="flex w-fit items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/15 backdrop-blur-xs">
            <Layers3 className="h-5 w-5 text-white" />
          </div>
          <div>
            <span className="block text-lg font-bold tracking-tight">DevTrack</span>
            <span className="block text-xs text-indigo-100">Developer Issue & Project Tracker</span>
          </div>
        </Link>

        <div className="max-w-md space-y-6">
          <h1 className="text-3xl font-bold leading-tight">
            Ship cleaner software with structured issue tracking.
          </h1>
          <p className="text-sm leading-relaxed text-indigo-100">
            Organize projects, prioritize bugs, assign engineering tasks, and keep every team
            member aligned from backlog to release.
          </p>
          <ul className="space-y-3">
            {HIGHLIGHTS.map((item) => (
              <li key={item} className="flex items-start gap-2.5 text-sm text-indigo-50">
                <CheckCircle2 className="mt-0.5 h-4.5 w-4.5 shrink-0 text-indigo-200" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        <p className="text-xs text-indigo-200/80">
          DevTrack • Frigga Cloud Labs Internship Assessment
        </p>
      </div>

      <div className="relative flex min-h-screen flex-col items-center justify-center px-4 py-10 sm:px-6 lg:px-10">
        <button
          type="button"
          onClick={toggleTheme}
          aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
          className="absolute right-4 top-4 inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 cursor-pointer"
        >
          {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
        </button>

        <div className="mb-8 flex items-center gap-2.5 lg:hidden">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white">
            <Layers3 className="h-5 w-5" />
          </div>
          <span className="text-lg font-bold text-slate-900 dark:text-slate-100">DevTrack</span>
        </div>

        <div className="w-full max-w-md">
          <Outlet />
        </div>
      </div>
    </div>
  );
}
