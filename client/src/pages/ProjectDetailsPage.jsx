import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  Bug,
  Calendar,
  Edit3,
  Plus,
  RefreshCw,
  Trash2,
  UserPlus,
  X,
} from 'lucide-react';
import ProjectFormModal from '../components/projects/ProjectFormModal';
import TaskFormModal from '../components/tasks/TaskFormModal';
import {
  Avatar,
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  ConfirmModal,
  Input,
  LoadingState,
  Select,
} from '../components/ui';
import useAuth from '../hooks/useAuth';
import useToast from '../hooks/useToast';
import { projectService } from '../services/projectService';
import { taskService } from '../services/taskService';
import { userService } from '../services/userService';
import {
  PRIORITY_META,
  PROJECT_STATUS_META,
  ROLE_META,
  TYPE_META,
} from '../utils/constants';

function formatDisplayDate(value) {
  if (!value) return 'Not set';
  return new Date(value).toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

export default function ProjectDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const toast = useToast();

  const [project, setProject] = useState(null);
  const [projectTasks, setProjectTasks] = useState([]);
  const [allUsers, setAllUsers] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  const [editOpen, setEditOpen] = useState(false);
  const [taskModalOpen, setTaskModalOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  const [selectedUserId, setSelectedUserId] = useState('');
  const [memberEmail, setMemberEmail] = useState('');
  const [isManagingMember, setIsManagingMember] = useState(false);
  const [memberError, setMemberError] = useState('');
  const [memberNotice, setMemberNotice] = useState('');

  const fetchDetails = useCallback(async () => {
    setIsLoading(true);
    setError('');
    try {
      const [projData, tasksData, usersData] = await Promise.all([
        projectService.getProjectById(id),
        taskService.getProjectTasks(id, { limit: 20 }),
        userService.getUsers().catch(() => []),
      ]);
      setProject(projData);
      setProjectTasks(tasksData.tasks || []);
      setAllUsers(usersData);
    } catch (err) {
      setError(err.message || 'Unable to load project details.');
    } finally {
      setIsLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchDetails();
  }, [fetchDetails]);

  const canManage =
    user?.role === 'admin' ||
    (project?.owner?._id && String(project.owner._id) === String(user?.id));

  const availableUsers = useMemo(() => {
    if (!project?.members) return [];
    const memberIds = new Set(project.members.map((m) => String(m._id)));
    return allUsers.filter((u) => !memberIds.has(String(u.id)));
  }, [allUsers, project]);

  const handleAddMember = async (event) => {
    event.preventDefault();
    setMemberError('');
    setMemberNotice('');

    const payload = selectedUserId
      ? { userId: selectedUserId }
      : memberEmail.trim()
        ? { email: memberEmail.trim().toLowerCase() }
        : null;

    if (!payload) {
      setMemberError('Select a user from the list or enter a registered email.');
      return;
    }

    setIsManagingMember(true);
    try {
      const updated = await projectService.addMember(project._id, payload);
      setProject(updated);
      setSelectedUserId('');
      setMemberEmail('');
      setMemberNotice('Member added to project.');
    } catch (err) {
      setMemberError(err.message || 'Failed to add member.');
    } finally {
      setIsManagingMember(false);
    }
  };

  const handleRemoveMember = async (memberId) => {
    setMemberError('');
    setMemberNotice('');
    setIsManagingMember(true);
    try {
      const updated = await projectService.removeMember(project._id, memberId);
      setProject(updated);
      setMemberNotice('Member removed from project.');
    } catch (err) {
      setMemberError(err.message || 'Failed to remove member.');
    } finally {
      setIsManagingMember(false);
    }
  };

  const canTransitionTaskStatus = (task) => {
    if (!user) return false;
    if (canManage || user.role === 'manager') return true;
    if (String(task.createdBy?._id || task.createdBy) === String(user.id)) return true;
    return task.assignedTo && String(task.assignedTo._id) === String(user.id);
  };

  const handleTaskStatusChange = async (taskId, nextStatus) => {
    try {
      const updated = await taskService.updateTaskStatus(taskId, nextStatus);
      toast.success(`${updated.taskKey} status updated`);
      fetchDetails();
    } catch (err) {
      const msg = err.message || 'Failed to update task status.';
      setError(msg);
      toast.error(msg);
    }
  };

  const handleDeleteProject = async () => {
    setIsDeleting(true);
    setDeleteError('');
    try {
      await projectService.deleteProject(project._id);
      navigate('/projects', { replace: true });
    } catch (err) {
      setDeleteError(err.message || 'Failed to delete project.');
      setIsDeleting(false);
    }
  };

  if (isLoading) {
    return <LoadingState label="Loading project details..." />;
  }

  if (error || !project) {
    return (
      <Card className="py-12 text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-50 text-rose-600">
          <AlertCircle className="h-6 w-6" />
        </div>
        <h2 className="mt-4 text-lg font-semibold text-slate-900">Unable to open project</h2>
        <p className="mt-1 text-sm text-slate-500">{error || 'Project not found.'}</p>
        <div className="mt-5 flex justify-center gap-3">
          <Link to="/projects">
            <Button variant="outline" leftIcon={ArrowLeft}>
              Back to Projects
            </Button>
          </Link>
          <Button leftIcon={RefreshCw} onClick={fetchDetails}>
            Retry
          </Button>
        </div>
      </Card>
    );
  }

  const statusMeta = PROJECT_STATUS_META[project.status] || PROJECT_STATUS_META.active;
  const stats = project.taskStats || { total: 0, open: 0, completed: 0 };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-2">
          <Link
            to="/projects"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-indigo-600"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back to Projects
          </Link>
          <div className="flex flex-wrap items-center gap-2.5">
            <Badge variant="primary">{project.key}</Badge>
            <h2 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
              {project.name}
            </h2>
            <Badge variant={statusMeta.variant} dot>
              {statusMeta.label}
            </Badge>
          </div>
          <p className="max-w-2xl text-sm text-slate-600 dark:text-slate-300">
            {project.description || 'No project description provided.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link to={`/bug-report?projectId=${project._id}`}>
            <Button variant="outline" leftIcon={Bug}>
              Report Bug
            </Button>
          </Link>
          <Button leftIcon={Plus} onClick={() => setTaskModalOpen(true)}>
            Add Task
          </Button>
          {canManage && (
            <>
              <Button variant="outline" leftIcon={Edit3} onClick={() => setEditOpen(true)}>
                Edit
              </Button>
              <Button
                variant="danger"
                leftIcon={Trash2}
                onClick={() => {
                  setDeleteError('');
                  setDeleteOpen(true);
                }}
              >
                Delete
              </Button>
            </>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Card>
          <p className="text-xs font-medium uppercase tracking-wider text-slate-400">Owner</p>
          <div className="mt-2 flex items-center gap-2.5">
            <Avatar name={project.owner?.name || ''} initials="" size="sm" />
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-slate-900">
                {project.owner?.name || 'Unknown'}
              </p>
              <p className="truncate text-xs text-slate-500">{project.owner?.email}</p>
            </div>
          </div>
        </Card>

        <Card>
          <p className="text-xs font-medium uppercase tracking-wider text-slate-400">Timeline</p>
          <div className="mt-2 space-y-1 text-xs text-slate-600">
            <p className="flex items-center gap-1.5">
              <Calendar className="h-3.5 w-3.5 text-slate-400" />
              Start: <span className="font-semibold text-slate-800">{formatDisplayDate(project.startDate)}</span>
            </p>
            <p className="flex items-center gap-1.5">
              <Calendar className="h-3.5 w-3.5 text-slate-400" />
              Due: <span className="font-semibold text-slate-800">{formatDisplayDate(project.dueDate)}</span>
            </p>
          </div>
        </Card>

        <Card>
          <p className="text-xs font-medium uppercase tracking-wider text-slate-400">Task Summary</p>
          <p className="mt-2 text-lg font-bold text-slate-900">
            {stats.total} Total ({stats.open} Open)
          </p>
          <p className="mt-0.5 text-xs text-slate-500">{stats.completed} completed</p>
        </Card>
      </div>

      <Card padding={false} className="overflow-hidden">
        <CardHeader className="border-b border-slate-100 p-5">
          <div>
            <CardTitle>Project Tasks & Bugs ({projectTasks.length})</CardTitle>
            <CardDescription>Issues tracked inside {project.key}</CardDescription>
          </div>
          <Link to="/tasks" className="text-xs font-semibold text-indigo-600 hover:text-indigo-700">
            View all issues →
          </Link>
        </CardHeader>
        <CardContent className="mt-0">
          {projectTasks.length === 0 ? (
            <div className="py-10 text-center text-sm text-slate-500">
              No tasks or bugs in this project yet. Click &quot;Add Task&quot; to create one.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-100 bg-slate-50/70 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:border-slate-800 dark:bg-slate-800/60 dark:text-slate-400">
                  <tr>
                    <th className="px-5 py-3">Issue</th>
                    <th className="px-5 py-3">Type</th>
                    <th className="px-5 py-3">Priority</th>
                    <th className="px-5 py-3">Status</th>
                    <th className="px-5 py-3">Assignee</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {projectTasks.map((task) => {
                    const type = TYPE_META[task.type] || TYPE_META.task;
                    const priority = PRIORITY_META[task.priority] || PRIORITY_META.medium;
                    return (
                      <tr key={task._id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                        <td className="px-5 py-3.5">
                          <Link to={`/tasks/${task._id}`} className="group block">
                            <span className="text-xs font-semibold text-indigo-600 dark:text-indigo-400">
                              {task.taskKey}
                            </span>
                            <p className="font-medium text-slate-900 group-hover:text-indigo-700 dark:text-slate-100 dark:group-hover:text-indigo-400">
                              {task.title}
                            </p>
                          </Link>
                        </td>
                        <td className="px-5 py-3.5">
                          <Badge variant={type.variant}>{type.label}</Badge>
                        </td>
                        <td className="px-5 py-3.5">
                          <Badge variant={priority.variant}>{priority.label}</Badge>
                        </td>
                        <td className="px-5 py-3.5">
                          <select
                            aria-label={`Status for ${task.taskKey}`}
                            value={task.status}
                            disabled={!canTransitionTaskStatus(task)}
                            onChange={(e) => handleTaskStatusChange(task._id, e.target.value)}
                            className="h-8 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 disabled:cursor-not-allowed disabled:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:disabled:bg-slate-800"
                          >
                            <option value="todo">To Do</option>
                            <option value="in_progress">In Progress</option>
                            <option value="in_review">In Review</option>
                            <option value="done">Done</option>
                          </select>
                        </td>
                        <td className="px-5 py-3.5">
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
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <div>
            <CardTitle>Project Members ({project.members?.length || 0})</CardTitle>
            <CardDescription>
              Members granted access to collaborate and be assigned tasks in {project.key}
            </CardDescription>
          </div>
        </CardHeader>

        <CardContent className="space-y-5">
          {memberError && (
            <div
              role="alert"
              className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700"
            >
              {memberError}
            </div>
          )}

          {memberNotice && (
            <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-medium text-emerald-700">
              {memberNotice}
            </div>
          )}

          {canManage && (
            <form
              onSubmit={handleAddMember}
              className="grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4 md:grid-cols-5 md:items-end"
            >
              <Select
                label="Select User"
                placeholder={
                  availableUsers.length ? 'Choose team member...' : 'All users already added'
                }
                value={selectedUserId}
                onChange={(e) => {
                  setSelectedUserId(e.target.value);
                  if (e.target.value) setMemberEmail('');
                }}
                disabled={isManagingMember || availableUsers.length === 0}
                options={availableUsers.map((u) => ({
                  value: u.id,
                  label: `${u.name} (${u.email})`,
                }))}
                className="md:col-span-2"
              />

              <Input
                label="Or Add by Email"
                type="email"
                placeholder="teammate@example.com"
                value={memberEmail}
                onChange={(e) => {
                  setMemberEmail(e.target.value);
                  if (e.target.value) setSelectedUserId('');
                }}
                disabled={isManagingMember}
                className="md:col-span-2"
              />

              <Button
                type="submit"
                leftIcon={UserPlus}
                loading={isManagingMember}
                className="w-full"
              >
                Add Member
              </Button>
            </form>
          )}

          <div className="divide-y divide-slate-100 rounded-xl border border-slate-200">
            {project.members?.map((member) => {
              const isOwner = String(member._id) === String(project.owner?._id);
              const roleMeta = ROLE_META[member.role] || ROLE_META.developer;

              return (
                <div
                  key={member._id}
                  className="flex flex-col gap-3 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <Avatar name={member.name} initials="" size="sm" />
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="truncate text-sm font-semibold text-slate-900">
                          {member.name}
                        </p>
                        {isOwner && <Badge variant="primary">Owner</Badge>}
                        <Badge variant={roleMeta.variant}>{roleMeta.label}</Badge>
                      </div>
                      <p className="truncate text-xs text-slate-500">{member.email}</p>
                    </div>
                  </div>

                  {canManage && !isOwner && (
                    <Button
                      variant="ghost"
                      size="sm"
                      leftIcon={X}
                      disabled={isManagingMember}
                      onClick={() => handleRemoveMember(member._id)}
                      className="text-rose-600 hover:bg-rose-50 hover:text-rose-700 self-start sm:self-auto"
                    >
                      Remove
                    </Button>
                  )}
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      <ProjectFormModal
        isOpen={editOpen}
        onClose={() => setEditOpen(false)}
        project={project}
        onSaved={(updated) => setProject(updated)}
      />

      <TaskFormModal
        isOpen={taskModalOpen}
        onClose={() => setTaskModalOpen(false)}
        defaultProjectId={project._id}
        onSaved={() => fetchDetails()}
      />

      <ConfirmModal
        isOpen={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        onConfirm={handleDeleteProject}
        title={`Delete ${project.key}`}
        message={`Are you sure you want to delete "${project.name}"? This permanently removes the project and all associated tasks, comments, and activity history.`}
        confirmLabel="Delete Project"
        loading={isDeleting}
        error={deleteError}
      />
    </div>
  );
}
