import { Link } from 'react-router-dom';
import { ArrowLeft, Compass } from 'lucide-react';
import { Button, Card } from '../components/ui';

export default function NotFoundPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 p-4 dark:bg-slate-950">
      <Card className="max-w-md text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-400">
          <Compass className="h-6 w-6" />
        </div>
        <p className="mt-4 text-xs font-bold uppercase tracking-widest text-indigo-600 dark:text-indigo-400">
          Error 404
        </p>
        <h1 className="mt-1 text-2xl font-bold text-slate-900 dark:text-slate-100">Page not found</h1>
        <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
          The DevTrack route you tried to open does not exist or may have moved.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link to="/dashboard">
            <Button leftIcon={ArrowLeft}>Go to Dashboard</Button>
          </Link>
          <Link to="/tasks">
            <Button variant="outline">Browse Tasks</Button>
          </Link>
        </div>
      </Card>
    </div>
  );
}
