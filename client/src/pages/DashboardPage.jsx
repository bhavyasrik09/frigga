import { useCallback, useEffect, useState } from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import {
  AlertCircle,
  AlertTriangle,
  ArrowUpRight,
  Bug,
  CheckCircle2,
  Clock,
  FolderKanban,
  Layers,
  Plus,
  RefreshCw,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Avatar,
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardSkeleton,
  CardTitle,
} from '../components/ui';
import useAuth from '../hooks/useAuth';
import { dashboardService } from '../services/dashboardService';
import { projectService } from '../services/projectService';
import { taskService } from '../services/taskService';
import {
  PRIORITY_META,
  PROJECT_STATUS_META,
  STATUS_META,
  TYPE_META,
} from '../utils/constants';

const ICON_TONE = {
  primary: 'bg-indigo-50 text-indigo-600',
  violet: 'bg-violet-50 text-violet-600',
  success: 'bg-emerald-50 text-emerald-600',
  warning: 'bg-amber-50 text-amber-600',
  danger: 'bg-rose-50 text-rose-600',
};

const PRIORITY_COLORS = {
  low: '#94a3b8',
  medium: '#0ea5e9',
  high: '#f59e0b',
  critical: '#e11d48',
};

export default function DashboardPage() {
  const { user } = useAuth();
  const { openCreateTaskModal, taskVersion } = useOutletContext() || {};

  const [stats, setStats] = useState(null);
  const [assignedTasks, setAssignedTasks] = useState([]);
  const [recentProjects, setRecentProjects] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchDashboard = useCallback(async () => {
    setIsLoading(true);
    setError('');
    try {
      const [statsData, assignedData, projectsData] = await Promise.all([
        dashboardService.getStats(),
        user?.id
          ? taskService.getTasks({ assignedTo: user.id, limit: 5 })
          : Promise.resolve({ tasks: [] }),
        projectService.getProjects({ limit: 4 }),
      ]);
      setStats(statsData);
      setAssignedTasks(assignedData.tasks || []);
      setRecentProjects(projectsData.projects || []);
    } catch (err) {
      setError(err.message || 'Failed to load dashboard statistics.');
    } finally {
      setIsLoading(false);
    }
  }, [user?.id, taskVersion]);

  useEffect(() => {
    fetchDashboard();
  }, [fetchDashboard]);

  const statCards = [
    {
      label: 'Total Projects',
      value: stats?.totalProjects ?? 0,
      hint: `${stats?.activeProjects ?? 0} active`,
      icon: FolderKanban,
      tone: 'primary',
    },
    {
      label: 'Total Tasks',
      value: stats?.totalTasks ?? 0,
      hint: `${stats?.inProgressTasks ?? 0} in progress • ${stats?.pendingTasks ?? 0} pending`,
      icon: Layers,
      tone: 'violet',
    },
    {
      label: 'Completed Tasks',
      value: stats?.completedTasks ?? 0,
      hint:
        stats?.totalTasks > 0
          ? `${Math.round((stats.completedTasks / stats.totalTasks) * 100)}% completion rate`
          : 'No tasks yet',
      icon: CheckCircle2,
      tone: 'success',
    },
    {
      label: 'Open Bugs',
      value: stats?.openBugs ?? 0,
      hint: `${stats?.totalBugs ?? 0} total reported`,
      icon: Bug,
      tone: 'warning',
    },
    {
      label: 'Critical Issues',
      value: stats?.criticalPriorityTasks ?? 0,
      hint: `${stats?.assignedToMeTasks ?? 0} assigned to you`,
      icon: AlertTriangle,
      tone: 'danger',
    },
  ];

  const statusData = stats?.taskDistributionByStatus || [];
  const priorityData = stats?.taskDistributionByPriority || [];
  const hasAnyTasks = (stats?.totalTasks || 0) > 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            Welcome back{user?.name ? `, ${user.name.split(' ')[0]}` : ''}
          </h2>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Live project, issue, and activity analytics across your workspace.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <Link to="/bug-report">
            <Button variant="outline" leftIcon={Bug}>
              Report Bug
            </Button>
          </Link>
          <Button leftIcon={Plus} onClick={openCreateTaskModal}>
            New Task
          </Button>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="flex flex-col gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex items-center gap-2.5">
            <AlertCircle className="h-4.5 w-4.5 shrink-0" />
            <span>{error}</span>
          </div>
          <Button variant="outline" size="sm" leftIcon={RefreshCw} onClick={fetchDashboard}>
            Retry
          </Button>
        </div>
      )}

      {isLoading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
          <CardSkeleton />
          <CardSkeleton />
          <CardSkeleton />
          <CardSkeleton />
          <CardSkeleton />
        </div>
      ) : (
        <>
          <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
            {statCards.map(({ label, value, hint, icon: Icon, tone }) => (
              <Card key={label} className="transition-shadow hover:shadow-sm">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                      {label}
                    </p>
                    <p className="mt-2 text-2xl font-bold text-slate-900 dark:text-slate-100">
                      {value}
                    </p>
                    <p className="mt-1 truncate text-xs text-slate-400 dark:text-slate-500">
                      {hint}
                    </p>
                  </div>
                  <div
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${ICON_TONE[tone]}`}
                  >
                    <Icon className="h-5 w-5" />
                  </div>
                </div>
              </Card>
            ))}
          </section>

          <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <div>
                  <CardTitle>Task Status Distribution</CardTitle>
                  <CardDescription>Tasks grouped across workflow stages</CardDescription>
                </div>
                <Badge variant="primary" dot>
                  Live
                </Badge>
              </CardHeader>
              <CardContent>
                {!hasAnyTasks ? (
                  <div className="flex h-64 items-center justify-center rounded-xl border border-dashed border-slate-200 text-sm text-slate-400">
                    No tasks yet — create a task to see status distribution.
                  </div>
                ) : (
                  <div className="h-64 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={statusData}
                        margin={{ top: 8, right: 12, left: -16, bottom: 0 }}
                      >
                        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                        <XAxis
                          dataKey="label"
                          tick={{ fill: '#64748b', fontSize: 12 }}
                          axisLine={false}
                          tickLine={false}
                        />
                        <YAxis
                          allowDecimals={false}
                          tick={{ fill: '#64748b', fontSize: 12 }}
                          axisLine={false}
                          tickLine={false}
                        />
                        <Tooltip
                          contentStyle={{
                            borderRadius: '0.75rem',
                            borderColor: '#e2e8f0',
                            boxShadow: '0 4px 12px rgba(15, 23, 42, 0.08)',
                          }}
                        />
                        <Bar dataKey="count" name="Tasks" fill="#4f46e5" radius={[8, 8, 0, 0]} barSize={40} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <div>
                  <CardTitle>Priority Distribution</CardTitle>
                  <CardDescription>Breakdown across Low, Medium, High, and Critical</CardDescription>
                </div>
                <Badge variant="violet" dot>
                  Priority Mix
                </Badge>
              </CardHeader>
              <CardContent>
                {!hasAnyTasks ? (
                  <div className="flex h-64 items-center justify-center rounded-xl border border-dashed border-slate-200 text-sm text-slate-400">
                    No tasks yet — priority breakdown will appear here.
                  </div>
                ) : (
                  <div className="grid h-64 grid-cols-1 items-center gap-4 sm:grid-cols-2">
                    <div className="h-56 w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie
                            data={priorityData.filter((d) => d.count > 0)}
                            dataKey="count"
                            nameKey="label"
                            cx="50%"
                            cy="50%"
                            innerRadius={48}
                            outerRadius={78}
                            paddingAngle={3}
                          >
                            {priorityData
                              .filter((d) => d.count > 0)
                              .map((entry) => (
                                <Cell
                                  key={entry.priority}
                                  fill={PRIORITY_COLORS[entry.priority] || '#6366f1'}
                                />
                              ))}
                          </Pie>
                          <Tooltip
                            contentStyle={{
                              borderRadius: '0.75rem',
                              borderColor: '#e2e8f0',
                              boxShadow: '0 4px 12px rgba(15, 23, 42, 0.08)',
                            }}
                          />
                        </PieChart>
                      </ResponsiveContainer>
                    </div>

                    <div className="space-y-2.5">
                      {priorityData.map((entry) => (
                        <div
                          key={entry.priority}
                          className="flex items-center justify-between rounded-lg border border-slate-100 bg-slate-50/70 px-3 py-2 text-xs"
                        >
                          <div className="flex items-center gap-2">
                            <span
                              className="h-2.5 w-2.5 rounded-full"
                              style={{ backgroundColor: PRIORITY_COLORS[entry.priority] }}
                            />
                            <span className="font-medium text-slate-700">{entry.label}</span>
                          </div>
                          <span className="font-bold text-slate-900">{entry.count}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </section>

          <section className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            <Card padding={false} className="overflow-hidden">
              <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4 dark:border-slate-800">
                <div>
                  <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                    My Assigned Tasks
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Issues currently assigned to you
                  </p>
                </div>
                <Link
                  to="/tasks"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-700 dark:text-indigo-400"
                >
                  All <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              </div>
              {assignedTasks.length === 0 ? (
                <div className="px-5 py-10 text-center text-sm text-slate-500 dark:text-slate-400">
                  No tasks assigned to you right now.
                </div>
              ) : (
                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                  {assignedTasks.map((task) => {
                    const status = STATUS_META[task.status] || STATUS_META.todo;
                    const priority = PRIORITY_META[task.priority] || PRIORITY_META.medium;
                    const type = TYPE_META[task.type] || TYPE_META.task;
                    return (
                      <Link
                        key={task._id}
                        to={`/tasks/${task._id}`}
                        className="block px-5 py-3.5 transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/50"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-indigo-600 dark:text-indigo-400">
                            {task.taskKey}
                          </span>
                          <div className="flex items-center gap-1.5">
                            <Badge variant={type.variant}>{type.label}</Badge>
                            <Badge variant={priority.variant}>{priority.label}</Badge>
                          </div>
                        </div>
                        <p className="mt-1 truncate text-sm font-medium text-slate-900 dark:text-slate-100">
                          {task.title}
                        </p>
                        <div className="mt-1.5">
                          <Badge variant={status.variant} dot>
                            {status.label}
                          </Badge>
                        </div>
                      </Link>
                    );
                  })}
                </div>
              )}
            </Card>

            <Card padding={false} className="overflow-hidden">
              <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4 dark:border-slate-800">
                <div>
                  <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                    Recent Projects
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Your latest updated projects
                  </p>
                </div>
                <Link
                  to="/projects"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-700 dark:text-indigo-400"
                >
                  All <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              </div>
              {recentProjects.length === 0 ? (
                <div className="px-5 py-10 text-center text-sm text-slate-500 dark:text-slate-400">
                  No projects yet. Create one from the Projects page.
                </div>
              ) : (
                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                  {recentProjects.map((project) => {
                    const pStatus =
                      PROJECT_STATUS_META[project.status] || PROJECT_STATUS_META.active;
                    const tStats = project.taskStats || { total: 0, open: 0, completed: 0 };
                    return (
                      <Link
                        key={project._id}
                        to={`/projects/${project._id}`}
                        className="block px-5 py-3.5 transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/50"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                            {project.key}
                          </span>
                          <Badge variant={pStatus.variant} dot>
                            {pStatus.label}
                          </Badge>
                        </div>
                        <p className="mt-1 truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
                          {project.name}
                        </p>
                        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                          {tStats.open} open • {tStats.completed} done •{' '}
                          {project.members?.length || 0} members
                        </p>
                      </Link>
                    );
                  })}
                </div>
              )}
            </Card>

            <Card>
              <CardHeader>
                <div>
                  <CardTitle>Recent Activity</CardTitle>
                  <CardDescription>Latest automated workspace events</CardDescription>
                </div>
                <Link
                  to="/activity"
                  className="text-xs font-semibold text-indigo-600 hover:text-indigo-700"
                >
                  See all
                </Link>
              </CardHeader>
              <CardContent className="space-y-4">
                {(stats?.recentActivity || []).length === 0 ? (
                  <p className="py-6 text-center text-sm text-slate-500">
                    No recent activity recorded yet.
                  </p>
                ) : (
                  stats.recentActivity.slice(0, 6).map((item) => (
                    <div key={item._id} className="flex items-start gap-3">
                      <Avatar
                        initials=""
                        name={item.user?.name || ''}
                        size="sm"
                      />
                      <div className="min-w-0 flex-1 text-xs leading-relaxed">
                        <p className="text-slate-700">
                          <span className="font-semibold text-slate-900">
                            {item.user?.name || 'Someone'}
                          </span>{' '}
                          — {item.description}
                        </p>
                        <p className="mt-0.5 flex items-center gap-1 text-[11px] text-slate-400">
                          <Clock className="h-3 w-3" />
                          <span>
                            {item.project?.key ? `${item.project.key} • ` : ''}
                            {new Date(item.createdAt).toLocaleString()}
                          </span>
                        </p>
                      </div>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>
          </section>
        </>
      )}
    </div>
  );
}
