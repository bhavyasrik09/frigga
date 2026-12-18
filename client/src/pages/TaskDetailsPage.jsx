import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  Calendar,
  Clock,
  Edit3,
  MessageSquare,
  RefreshCw,
  Send,
  Tag,
  Trash2,
} from 'lucide-react';
import TaskFormModal from '../components/tasks/TaskFormModal';
import {
  Avatar,
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  ConfirmModal,
  LoadingState,
  Pagination,
  Select,
  Textarea,
} from '../components/ui';
import useAuth from '../hooks/useAuth';
import useToast from '../hooks/useToast';
import { activityService } from '../services/activityService';
import { commentService } from '../services/commentService';
import { taskService } from '../services/taskService';
import { PRIORITY_META, ROLE_META, STATUS_META, TYPE_META } from '../utils/constants';

export default function TaskDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const toast = useToast();

  const [task, setTask] = useState(null);
  const [comments, setComments] = useState([]);
  const [activities, setActivities] = useState([]);
  const [activityPagination, setActivityPagination] = useState(null);
  const [activityPage, setActivityPage] = useState(1);

  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [mutationError, setMutationError] = useState('');
  const [isUpdating, setIsUpdating] = useState(false);

  const [commentContent, setCommentContent] = useState('');
  const [commentError, setCommentError] = useState('');
  const [isPostingComment, setIsPostingComment] = useState(false);
  const [deletingCommentId, setDeletingCommentId] = useState('');

  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  const loadTaskAndComments = useCallback(async () => {
    setIsLoading(true);
    setError('');
    try {
      const [taskData, commentsData] = await Promise.all([
        taskService.getTaskById(id),
        commentService.getTaskComments(id),
      ]);
      setTask(taskData);
      setComments(commentsData || []);
    } catch (err) {
      setError(err.message || 'Unable to load task details.');
    } finally {
      setIsLoading(false);
    }
  }, [id]);

  const loadTaskActivities = useCallback(
    async (pageNum = activityPage) => {
      try {
        const actData = await activityService.getTaskActivities(id, {
          page: pageNum,
          limit: 8,
        });
        setActivities(actData.activities || []);
        setActivityPagination(actData.pagination || null);
      } catch {
        setActivities([]);
      }
    },
    [id, activityPage]
  );

  useEffect(() => {
    loadTaskAndComments();
  }, [loadTaskAndComments]);

  useEffect(() => {
    loadTaskActivities(activityPage);
  }, [loadTaskActivities, activityPage]);

  const isProjectManagerOrOwner =
    user?.role === 'admin' ||
    user?.role === 'manager' ||
    String(task?.project?.owner) === String(user?.id);

  const canModify =
    isProjectManagerOrOwner ||
    String(task?.createdBy?._id) === String(user?.id);

  const canChangeStatus =
    canModify || (task?.assignedTo && String(task.assignedTo._id) === String(user?.id));

  const canDeleteComment = (comment) =>
    isProjectManagerOrOwner ||
    String(comment.author?._id) === String(user?.id);

  const refreshActivities = useCallback(() => {
    if (activityPage === 1) {
      return loadTaskActivities(1);
    }
    setActivityPage(1);
    return undefined;
  }, [activityPage, loadTaskActivities]);

  const handleStatusChange = async (event) => {
    const nextStatus = event.target.value;
    setIsUpdating(true);
    setMutationError('');
    try {
      const updated = await taskService.updateTaskStatus(task._id, nextStatus);
      setTask(updated);
      toast.success(`${updated.taskKey} status updated`);
      await refreshActivities();
    } catch (err) {
      setMutationError(err.message || 'Failed to update status.');
    } finally {
      setIsUpdating(false);
    }
  };

  const handleFieldUpdate = async (patch) => {
    setIsUpdating(true);
    setMutationError('');
    try {
      const updated = await taskService.updateTask(task._id, patch);
      setTask(updated);
      toast.success(`${updated.taskKey} updated`);
      await refreshActivities();
    } catch (err) {
      setMutationError(err.message || 'Failed to update task.');
    } finally {
      setIsUpdating(false);
    }
  };

  const handleAddComment = async (event) => {
    event.preventDefault();
    const trimmed = commentContent.trim();
    if (!trimmed) {
      setCommentError('Please enter a comment before posting.');
      return;
    }

    setIsPostingComment(true);
    setCommentError('');
    try {
      const created = await commentService.addTaskComment(task._id, trimmed);
      setComments((prev) => [...prev, created]);
      setCommentContent('');
      toast.success('Comment posted');
      await refreshActivities();
    } catch (err) {
      setCommentError(err.message || 'Failed to post comment.');
    } finally {
      setIsPostingComment(false);
    }
  };

  const handleDeleteComment = async (commentId) => {
    setDeletingCommentId(commentId);
    setCommentError('');
    try {
      await commentService.deleteComment(commentId);
      setComments((prev) => prev.filter((c) => c._id !== commentId));
      toast.info('Comment deleted');
      await refreshActivities();
    } catch (err) {
      setCommentError(err.message || 'Failed to delete comment.');
    } finally {
      setDeletingCommentId('');
    }
  };

  const handleDeleteTask = async () => {
    setIsDeleting(true);
    setDeleteError('');
    try {
      await taskService.deleteTask(task._id);
      toast.success(`Deleted ${task.taskKey}`);
      navigate('/tasks', { replace: true });
    } catch (err) {
      setDeleteError(err.message || 'Failed to delete task.');
      setIsDeleting(false);
    }
  };

  if (isLoading) {
    return <LoadingState label="Loading task details..." />;
  }

  if (error || !task) {
    return (
      <Card className="py-12 text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-50 text-rose-600 dark:bg-rose-950/60 dark:text-rose-400">
          <AlertCircle className="h-6 w-6" />
        </div>
        <h2 className="mt-4 text-lg font-semibold text-slate-900 dark:text-slate-100">
          Unable to load task
        </h2>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          {error || 'Task not found.'}
        </p>
        <div className="mt-5 flex justify-center gap-3">
          <Link to="/tasks">
            <Button variant="outline" leftIcon={ArrowLeft}>
              Back to Tasks
            </Button>
          </Link>
          <Button leftIcon={RefreshCw} onClick={loadTaskAndComments}>
            Retry
          </Button>
        </div>
      </Card>
    );
  }

  const typeMeta = TYPE_META[task.type] || TYPE_META.task;
  const statusMeta = STATUS_META[task.status] || STATUS_META.todo;
  const priorityMeta = PRIORITY_META[task.priority] || PRIORITY_META.medium;
  const projectMembers = task.project?.members || [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-2.5">
          <Link
            to="/tasks"
            className="inline-flex w-fit items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-indigo-600 dark:text-slate-400 dark:hover:text-indigo-400"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back to Tasks & Issues
          </Link>

          <div className="flex flex-wrap items-center gap-2.5">
            <span className="rounded-md bg-indigo-50 px-2.5 py-1 text-xs font-bold text-indigo-700 dark:bg-indigo-950/70 dark:text-indigo-300">
              {task.taskKey}
            </span>
            <Badge variant={typeMeta.variant}>{typeMeta.label}</Badge>
            <Badge variant={priorityMeta.variant}>{priorityMeta.label}</Badge>
            <Badge variant={statusMeta.variant} dot>
              {statusMeta.label}
            </Badge>
          </div>

          <h2 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            {task.title}
          </h2>
        </div>

        {canModify && (
          <div className="flex flex-wrap items-center gap-2.5">
            <Button variant="outline" leftIcon={Edit3} onClick={() => setEditOpen(true)}>
              Edit Task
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
          </div>
        )}
      </div>

      {mutationError && (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-300"
        >
          <AlertCircle className="h-4.5 w-4.5 shrink-0" />
          <span>{mutationError}</span>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle>Description</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="whitespace-pre-line text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                {task.description || 'No description provided.'}
              </p>

              {task.environment && (
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-700 dark:bg-slate-800/60">
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Environment
                  </p>
                  <p className="mt-1 text-sm text-slate-800 dark:text-slate-200">
                    {task.environment}
                  </p>
                </div>
              )}

              {task.stepsToReproduce && (
                <div className="rounded-lg border border-rose-100 bg-rose-50/60 p-3.5 dark:border-rose-900/60 dark:bg-rose-950/30">
                  <p className="text-xs font-semibold uppercase tracking-wider text-rose-700 dark:text-rose-400">
                    Steps to Reproduce
                  </p>
                  <pre className="mt-1.5 whitespace-pre-wrap font-sans text-sm text-slate-700 dark:text-slate-300">
                    {task.stepsToReproduce}
                  </pre>
                </div>
              )}

              {task.labels?.length > 0 && (
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <Tag className="h-3.5 w-3.5 text-slate-400" />
                  {task.labels.map((label) => (
                    <Badge key={label} variant="neutral">
                      #{label}
                    </Badge>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <MessageSquare className="h-4.5 w-4.5 text-indigo-600 dark:text-indigo-400" />
                <CardTitle>Comments ({comments.length})</CardTitle>
              </div>
            </CardHeader>

            <CardContent className="space-y-5">
              {commentError && (
                <div
                  role="alert"
                  className="flex items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-300"
                >
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  <span>{commentError}</span>
                </div>
              )}

              {comments.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-200 py-8 text-center text-sm text-slate-500 dark:border-slate-700 dark:text-slate-400">
                  No comments yet. Start the discussion below.
                </div>
              ) : (
                <div className="space-y-3.5">
                  {comments.map((comment) => {
                    const authorRole =
                      ROLE_META[comment.author?.role]?.label || comment.author?.role || 'Member';
                    return (
                      <div
                        key={comment._id}
                        className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-800/50"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <Avatar initials="" name={comment.author?.name || ''} size="sm" />
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-2">
                                <p className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
                                  {comment.author?.name || 'User'}
                                </p>
                                <Badge variant="neutral">{authorRole}</Badge>
                              </div>
                              <p className="text-[11px] text-slate-400">
                                {new Date(comment.createdAt).toLocaleString()}
                              </p>
                            </div>
                          </div>

                          {canDeleteComment(comment) && (
                            <Button
                              variant="ghost"
                              size="sm"
                              leftIcon={Trash2}
                              loading={deletingCommentId === comment._id}
                              onClick={() => handleDeleteComment(comment._id)}
                              className="text-rose-600 hover:bg-rose-50 hover:text-rose-700 dark:text-rose-400 dark:hover:bg-rose-950/50"
                            >
                              Delete
                            </Button>
                          )}
                        </div>
                        <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                          {comment.content}
                        </p>
                      </div>
                    );
                  })}
                </div>
              )}

              <form
                onSubmit={handleAddComment}
                noValidate
                className="space-y-3 border-t border-slate-100 pt-4 dark:border-slate-800"
              >
                <Textarea
                  label="Add a comment"
                  rows={3}
                  placeholder="Share debugging findings, PR links, or review feedback..."
                  value={commentContent}
                  onChange={(e) => {
                    setCommentContent(e.target.value);
                    if (commentError) setCommentError('');
                  }}
                  disabled={isPostingComment}
                />
                <div className="flex justify-end">
                  <Button
                    type="submit"
                    size="sm"
                    leftIcon={Send}
                    loading={isPostingComment}
                  >
                    Post Comment
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <Clock className="h-4.5 w-4.5 text-indigo-600 dark:text-indigo-400" />
                <CardTitle>Activity Timeline</CardTitle>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              {activities.length === 0 ? (
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  No activity recorded for this task yet.
                </p>
              ) : (
                <>
                  <div className="space-y-3">
                    {activities.map((item) => (
                      <div
                        key={item._id}
                        className="flex items-start gap-3 rounded-lg border border-slate-100 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-800/40"
                      >
                        <Avatar initials="" name={item.user?.name || ''} size="xs" />
                        <div className="min-w-0 flex-1 text-xs">
                          <p className="text-slate-700 dark:text-slate-300">
                            <span className="font-semibold text-slate-900 dark:text-slate-100">
                              {item.user?.name || 'User'}
                            </span>{' '}
                            — {item.description}
                          </p>
                          <p className="mt-0.5 text-[11px] text-slate-400">
                            {new Date(item.createdAt).toLocaleString()}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                  <Pagination pagination={activityPagination} onPageChange={setActivityPage} />
                </>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Issue Properties</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <Select
                label="Status"
                value={task.status}
                onChange={handleStatusChange}
                disabled={isUpdating || !canChangeStatus}
                options={[
                  { value: 'todo', label: 'To Do' },
                  { value: 'in_progress', label: 'In Progress' },
                  { value: 'in_review', label: 'In Review' },
                  { value: 'done', label: 'Done' },
                ]}
              />

              <Select
                label="Priority"
                value={task.priority}
                onChange={(e) => handleFieldUpdate({ priority: e.target.value })}
                disabled={isUpdating || !canModify}
                options={[
                  { value: 'low', label: 'Low' },
                  { value: 'medium', label: 'Medium' },
                  { value: 'high', label: 'High' },
                  { value: 'critical', label: 'Critical' },
                ]}
              />

              <Select
                label="Assignee"
                placeholder="Unassigned"
                value={task.assignedTo?._id || ''}
                onChange={(e) => handleFieldUpdate({ assignedTo: e.target.value || null })}
                disabled={isUpdating || !canModify}
                options={projectMembers.map((m) => ({
                  value: m._id,
                  label: m.name,
                }))}
              />

              <div className="space-y-2.5 border-t border-slate-100 pt-4 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
                <div className="flex items-center justify-between gap-2">
                  <span>Project</span>
                  {task.project ? (
                    <Link
                      to={`/projects/${task.project._id}`}
                      className="font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
                    >
                      {task.project.key} — {task.project.name}
                    </Link>
                  ) : (
                    <span>—</span>
                  )}
                </div>

                <div className="flex items-center justify-between gap-2">
                  <span>Created By</span>
                  <div className="flex items-center gap-1.5">
                    <Avatar initials="" name={task.createdBy?.name || ''} size="xs" />
                    <span className="font-medium text-slate-700 dark:text-slate-200">
                      {task.createdBy?.name || 'Unknown'}
                    </span>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2">
                  <span>Due Date</span>
                  <span className="inline-flex items-center gap-1 font-medium text-slate-700 dark:text-slate-200">
                    <Calendar className="h-3.5 w-3.5" />
                    {task.dueDate ? new Date(task.dueDate).toLocaleDateString() : 'Not set'}
                  </span>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      <TaskFormModal
        isOpen={editOpen}
        onClose={() => setEditOpen(false)}
        task={task}
        onSaved={(updated) => {
          setTask(updated);
          loadTaskActivities(1);
        }}
      />

      <ConfirmModal
        isOpen={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        onConfirm={handleDeleteTask}
        title={`Delete ${task.taskKey}`}
        message={`Are you sure you want to delete "${task.title}"? This permanently removes the task and any comments.`}
        confirmLabel="Delete Task"
        loading={isDeleting}
        error={deleteError}
      />
    </div>
  );
}
