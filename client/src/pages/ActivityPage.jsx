import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Activity, AlertCircle, Clock, RefreshCw } from 'lucide-react';
import {
  Avatar,
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  LoadingState,
  Pagination,
} from '../components/ui';
import { activityService } from '../services/activityService';

export default function ActivityPage() {
  const [activities, setActivities] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [page, setPage] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchActivities = useCallback(async () => {
    setIsLoading(true);
    setError('');
    try {
      const data = await activityService.getWorkspaceActivities({ page, limit: 15 });
      setActivities(data.activities || []);
      setPagination(data.pagination || null);
    } catch (err) {
      setError(err.message || 'Failed to load workspace activity.');
    } finally {
      setIsLoading(false);
    }
  }, [page]);

  useEffect(() => {
    fetchActivities();
  }, [fetchActivities]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            Activity History
          </h2>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Automated audit trail of projects, tasks, assignments, and comments.
          </p>
        </div>
        <Button variant="outline" size="sm" leftIcon={RefreshCw} onClick={fetchActivities}>
          Refresh
        </Button>
      </div>

      {error && (
        <div
          role="alert"
          className="flex flex-col gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 sm:flex-row sm:items-center sm:justify-between dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-300"
        >
          <div className="flex items-center gap-2">
            <AlertCircle className="h-4.5 w-4.5 shrink-0" />
            <span>{error}</span>
          </div>
          <Button variant="outline" size="sm" onClick={fetchActivities}>
            Retry
          </Button>
        </div>
      )}

      {isLoading ? (
        <LoadingState label="Loading activity timeline..." />
      ) : activities.length === 0 ? (
        <Card className="py-12 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-400">
            <Activity className="h-6 w-6" />
          </div>
          <h3 className="mt-4 text-base font-semibold text-slate-900 dark:text-slate-100">
            No activity yet
          </h3>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Create projects, update tasks, or post comments to see live history here.
          </p>
        </Card>
      ) : (
        <>
          <Card>
            <CardHeader>
              <div>
                <CardTitle>Workspace Timeline</CardTitle>
                <CardDescription>Events scoped to your authorized projects</CardDescription>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              {activities.map((event) => (
                <div
                  key={event._id}
                  className="flex flex-col gap-2 rounded-xl border border-slate-100 bg-slate-50/70 p-4 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800 dark:bg-slate-800/50"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <Avatar initials="" name={event.user?.name || ''} size="sm" />
                    <div className="min-w-0">
                      <p className="text-sm text-slate-700 dark:text-slate-300">
                        <span className="font-semibold text-slate-900 dark:text-slate-100">
                          {event.user?.name || 'User'}
                        </span>{' '}
                        — {event.description}
                      </p>
                      <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-400">
                        {event.project && (
                          <Link to={`/projects/${event.project._id}`}>
                            <Badge variant="primary">{event.project.key}</Badge>
                          </Link>
                        )}
                        {event.task && (
                          <Link
                            to={`/tasks/${event.task._id}`}
                            className="font-medium text-indigo-600 hover:underline dark:text-indigo-400"
                          >
                            {event.task.taskKey}
                          </Link>
                        )}
                      </div>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5 text-xs text-slate-400">
                    <Clock className="h-3.5 w-3.5" />
                    <span>{new Date(event.createdAt).toLocaleString()}</span>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>

          <Pagination pagination={pagination} onPageChange={setPage} />
        </>
      )}
    </div>
  );
}
