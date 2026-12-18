import { useCallback, useEffect, useState } from 'react';
import { Link, useOutletContext, useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  Bug,
  Calendar,
  Columns3,
  Edit3,
  ListChecks,
  Plus,
  RefreshCw,
  Search,
  Trash2,
} from 'lucide-react';
import TaskFormModal from '../components/tasks/TaskFormModal';
import {
  Avatar,
  Badge,
  Button,
  Card,
  CardSkeleton,
  ConfirmModal,
  Input,
  Pagination,
  Select,
} from '../components/ui';
import useAuth from '../hooks/useAuth';
import useDebounce from '../hooks/useDebounce';
import useToast from '../hooks/useToast';
import { projectService } from '../services/projectService';
import { taskService } from '../services/taskService';
import { userService } from '../services/userService';
import { PRIORITY_META, TYPE_META } from '../utils/constants';

const PAGE_LIMIT = 10;

export default function TasksPage() {
  const { user } = useAuth();
  const toast = useToast();
  const { taskVersion } = useOutletContext() || {};
  const [searchParams] = useSearchParams();

  const [tasks, setTasks] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [projects, setProjects] = useState([]);
  const [users, setUsers] = useState([]);

  const [page, setPage] = useState(1);
  const querySearch = searchParams.get('search') || '';
  const [search, setSearch] = useState(querySearch);

  useEffect(() => {
    setSearch(querySearch);
    setPage(1);
  }, [querySearch]);
  const [projectFilter, setProjectFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('');
  const [assigneeFilter, setAssigneeFilter] = useState('');

  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [updatingStatusId, setUpdatingStatusId] = useState('');

  const [formOpen, setFormOpen] = useState(false);
  const [editingTask, setEditingTask] = useState(null);

  const [deletingTask, setDeletingTask] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  const debouncedSearch = useDebounce(search, 300);

  useEffect(() => {
    Promise.all([
      projectService.getProjects({ limit: 50 }).catch(() => ({ projects: [] })),
      userService.getUsers().catch(() => []),
    ]).then(([projData, usersData]) => {
      setProjects(projData.projects || []);
      setUsers(usersData || []);
    });
  }, []);

  const fetchTasks = useCallback(async () => {
    setIsLoading(true);
    setError('');
    try {
      const data = await taskService.getTasks({
        page,
        limit: PAGE_LIMIT,
        search: debouncedSearch,
        project: projectFilter,
        type: typeFilter,
        status: statusFilter,
        priority: priorityFilter,
        assignedTo: assigneeFilter,
      });
      setTasks(data.tasks || []);
      setPagination(data.pagination || null);
    } catch (err) {
      setError(err.message || 'Failed to load tasks.');
    } finally {
      setIsLoading(false);
    }
  }, [
    page,
    debouncedSearch,
    projectFilter,
    typeFilter,
    statusFilter,
    priorityFilter,
    assigneeFilter,
    taskVersion,
  ]);

  useEffect(() => {
    fetchTasks();
  }, [fetchTasks]);

  const handleFilterChange = (setter) => (event) => {
    setter(event.target.value);
    setPage(1);
  };

  const resetFilters = () => {
    setSearch('');
    setProjectFilter('');
    setTypeFilter('');
    setStatusFilter('');
    setPriorityFilter('');
    setAssigneeFilter('');
    setPage(1);
  };

  const handleStatusChange = async (taskId, nextStatus) => {
    setUpdatingStatusId(taskId);
    setError('');
    try {
      const updated = await taskService.updateTaskStatus(taskId, nextStatus);
      setTasks((prev) => prev.map((t) => (t._id === taskId ? updated : t)));
      toast.success(`${updated.taskKey} status updated`);
    } catch (err) {
      const msg = err.message || 'Unable to update task status.';
      setError(msg);
      toast.error(msg);
    } finally {
      setUpdatingStatusId('');
    }
  };

  const handleConfirmDelete = async () => {
    if (!deletingTask) return;
    setIsDeleting(true);
    setDeleteError('');
    try {
      await taskService.deleteTask(deletingTask._id);
      toast.success(`Deleted ${deletingTask.taskKey}`);
      setDeletingTask(null);
      if (tasks.length === 1 && page > 1) {
        setPage((prev) => prev - 1);
      } else {
        fetchTasks();
      }
    } catch (err) {
      setDeleteError(err.message || 'Failed to delete task.');
    } finally {
      setIsDeleting(false);
    }
  };

  const canModifyTask = (task) => {
    if (!user) return false;
    if (user.role === 'admin' || user.role === 'manager') return true;
    return String(task.createdBy?._id || task.createdBy) === String(user.id);
  };

  const canTransitionStatus = (task) => {
    if (canModifyTask(task)) return true;
    return task.assignedTo && String(task.assignedTo._id) === String(user?.id);
  };

  const hasActiveFilters = Boolean(
    search.trim() || projectFilter || typeFilter || statusFilter || priorityFilter || assigneeFilter
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            Tasks & Issues
          </h2>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Search, filter, assign, and track engineering tasks and bug reports.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <Link to="/kanban">
            <Button variant="outline" leftIcon={Columns3}>
              Kanban Board
            </Button>
          </Link>
          <Link to="/bug-report">
            <Button variant="outline" leftIcon={Bug}>
              Report Bug
            </Button>
          </Link>
          <Button
            leftIcon={Plus}
            onClick={() => {
              setEditingTask(null);
              setFormOpen(true);
            }}
          >
            New Task
          </Button>
        </div>
      </div>

      <Card padding={false} className="p-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-6">
          <Input
            placeholder="Search by key or title..."
            leftIcon={Search}
            value={search}
            onChange={handleFilterChange(setSearch)}
            className="sm:col-span-2 lg:col-span-2"
          />
          <Select
            placeholder="All Projects"
            value={projectFilter}
            onChange={handleFilterChange(setProjectFilter)}
            options={projects.map((p) => ({ value: p._id, label: `${p.key} — ${p.name}` }))}
          />
          <Select
            placeholder="All Types"
            value={typeFilter}
            onChange={handleFilterChange(setTypeFilter)}
            options={[
              { value: 'task', label: 'Task' },
              { value: 'bug', label: 'Bug' },
              { value: 'feature', label: 'Feature' },
            ]}
          />
          <Select
            placeholder="All Statuses"
            value={statusFilter}
            onChange={handleFilterChange(setStatusFilter)}
            options={[
              { value: 'todo', label: 'To Do' },
              { value: 'in_progress', label: 'In Progress' },
              { value: 'in_review', label: 'In Review' },
              { value: 'done', label: 'Done' },
            ]}
          />
          <Select
            placeholder="All Priorities"
            value={priorityFilter}
            onChange={handleFilterChange(setPriorityFilter)}
            options={[
              { value: 'low', label: 'Low' },
              { value: 'medium', label: 'Medium' },
              { value: 'high', label: 'High' },
              { value: 'critical', label: 'Critical' },
            ]}
          />
        </div>
        <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <Select
            placeholder="All Assignees"
            value={assigneeFilter}
            onChange={handleFilterChange(setAssigneeFilter)}
            options={users.map((u) => ({ value: u.id, label: u.name }))}
            className="sm:w-64"
          />
          {hasActiveFilters && (
            <Button variant="ghost" size="sm" onClick={resetFilters}>
              Clear all filters
            </Button>
          )}
        </div>
      </Card>

      {error && (
        <div
          role="alert"
          className="flex flex-col gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex items-center gap-2.5">
            <AlertCircle className="h-4.5 w-4.5 shrink-0" />
            <span>{error}</span>
          </div>
          <Button variant="outline" size="sm" leftIcon={RefreshCw} onClick={fetchTasks}>
            Retry
          </Button>
        </div>
      )}

      {isLoading ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          <CardSkeleton />
          <CardSkeleton />
          <CardSkeleton />
        </div>
      ) : tasks.length === 0 ? (
        <Card className="py-14 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
            <ListChecks className="h-6 w-6" />
          </div>
          <h3 className="mt-4 text-base font-semibold text-slate-900">
            {hasActiveFilters ? 'No tasks match your filters' : 'No tasks yet'}
          </h3>
          <p className="mt-1 text-sm text-slate-500">
            {hasActiveFilters
              ? 'Try clearing your search or filter selections.'
              : 'Create a task or report a bug inside one of your projects.'}
          </p>
          <div className="mt-5 flex justify-center gap-2.5">
            {hasActiveFilters ? (
              <Button variant="outline" onClick={resetFilters}>
                Reset Filters
              </Button>
            ) : (
              <Button
                leftIcon={Plus}
                onClick={() => {
                  setEditingTask(null);
                  setFormOpen(true);
                }}
              >
                Create Task
              </Button>
            )}
          </div>
        </Card>
      ) : (
        <>
          <Card padding={false} className="overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-100 bg-slate-50/70 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:border-slate-800 dark:bg-slate-800/60 dark:text-slate-400">
                  <tr>
                    <th className="px-5 py-3.5">Issue</th>
                    <th className="px-5 py-3.5">Project</th>
                    <th className="px-5 py-3.5">Type</th>
                    <th className="px-5 py-3.5">Priority</th>
                    <th className="px-5 py-3.5">Status</th>
                    <th className="px-5 py-3.5">Assignee</th>
                    <th className="px-5 py-3.5">Due</th>
                    <th className="px-5 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {tasks.map((task) => {
                    const type = TYPE_META[task.type] || TYPE_META.task;
                    const priority = PRIORITY_META[task.priority] || PRIORITY_META.medium;
                    return (
                      <tr
                        key={task._id}
                        className="transition-colors hover:bg-slate-50/80 dark:hover:bg-slate-800/40"
                      >
                        <td className="max-w-xs px-5 py-4">
                          <Link to={`/tasks/${task._id}`} className="group block">
                            <span className="text-xs font-semibold text-indigo-600 dark:text-indigo-400">
                              {task.taskKey}
                            </span>
                            <p className="mt-0.5 truncate font-medium text-slate-900 group-hover:text-indigo-700 dark:text-slate-100 dark:group-hover:text-indigo-400">
                              {task.title}
                            </p>
                          </Link>
                        </td>
                        <td className="px-5 py-4 whitespace-nowrap">
                          {task.project ? (
                            <Link
                              to={`/projects/${task.project._id}`}
                              className="text-xs font-semibold text-slate-600 hover:text-indigo-600 dark:text-slate-300 dark:hover:text-indigo-400"
                            >
                              {task.project.key}
                            </Link>
                          ) : (
                            <span className="text-xs text-slate-400">—</span>
                          )}
                        </td>
                        <td className="px-5 py-4 whitespace-nowrap">
                          <Badge variant={type.variant}>{type.label}</Badge>
                        </td>
                        <td className="px-5 py-4 whitespace-nowrap">
                          <Badge variant={priority.variant}>{priority.label}</Badge>
                        </td>
                        <td className="px-5 py-4 whitespace-nowrap">
                          <select
                            aria-label={`Status for ${task.taskKey}`}
                            value={task.status}
                            disabled={
                              updatingStatusId === task._id || !canTransitionStatus(task)
                            }
                            onChange={(e) => handleStatusChange(task._id, e.target.value)}
                            className="h-8 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 disabled:cursor-not-allowed disabled:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:disabled:bg-slate-800"
                          >
                            <option value="todo">To Do</option>
                            <option value="in_progress">In Progress</option>
                            <option value="in_review">In Review</option>
                            <option value="done">Done</option>
                          </select>
                        </td>
                        <td className="px-5 py-4 whitespace-nowrap">
                          {task.assignedTo ? (
                            <div className="flex items-center gap-2">
                              <Avatar initials="" name={task.assignedTo.name} size="xs" />
                              <span className="text-xs text-slate-700 dark:text-slate-300">
                                {task.assignedTo.name}
                              </span>
                            </div>
                          ) : (
                            <span className="text-xs text-slate-400">Unassigned</span>
                          )}
                        </td>
                        <td className="px-5 py-4 whitespace-nowrap text-xs text-slate-500">
                          {task.dueDate ? (
                            <span className="inline-flex items-center gap-1">
                              <Calendar className="h-3.5 w-3.5" />
                              {new Date(task.dueDate).toLocaleDateString()}
                            </span>
                          ) : (
                            '—'
                          )}
                        </td>
                        <td className="px-5 py-4 whitespace-nowrap text-right">
                          {canModifyTask(task) ? (
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingTask(task);
                                  setFormOpen(true);
                                }}
                                title="Edit task"
                                aria-label={`Edit ${task.taskKey}`}
                                className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100 hover:text-indigo-600 cursor-pointer"
                              >
                                <Edit3 className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setDeleteError('');
                                  setDeletingTask(task);
                                }}
                                title="Delete task"
                                aria-label={`Delete ${task.taskKey}`}
                                className="rounded-md p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          ) : (
                            <Link
                              to={`/tasks/${task._id}`}
                              className="text-xs font-semibold text-indigo-600 hover:text-indigo-700"
                            >
                              View
                            </Link>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Card>

          <Pagination pagination={pagination} onPageChange={setPage} />
        </>
      )}

      <TaskFormModal
        isOpen={formOpen}
        onClose={() => setFormOpen(false)}
        task={editingTask}
        onSaved={(_saved, action) => {
          if (action === 'created' && page !== 1) {
            setPage(1);
          } else {
            fetchTasks();
          }
        }}
      />

      <ConfirmModal
        isOpen={Boolean(deletingTask)}
        onClose={() => setDeletingTask(null)}
        onConfirm={handleConfirmDelete}
        title={`Delete ${deletingTask?.taskKey || 'Task'}`}
        message={`Are you sure you want to delete "${deletingTask?.title}"? Associated comments will also be removed.`}
        confirmLabel="Delete Task"
        loading={isDeleting}
        error={deleteError}
      />
    </div>
  );
}
