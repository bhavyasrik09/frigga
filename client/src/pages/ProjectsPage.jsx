import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  Edit3,
  FolderKanban,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  Users,
} from 'lucide-react';
import ProjectFormModal from '../components/projects/ProjectFormModal';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardSkeleton,
  CardTitle,
  ConfirmModal,
  Input,
  Pagination,
  Select,
} from '../components/ui';
import useAuth from '../hooks/useAuth';
import useDebounce from '../hooks/useDebounce';
import useToast from '../hooks/useToast';
import { projectService } from '../services/projectService';
import { PROJECT_STATUS_META } from '../utils/constants';

const PAGE_LIMIT = 9;

export default function ProjectsPage() {
  const { user } = useAuth();
  const toast = useToast();

  const [projects, setProjects] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  const [formModalOpen, setFormModalOpen] = useState(false);
  const [editingProject, setEditingProject] = useState(null);

  const [deletingProject, setDeletingProject] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  const debouncedSearch = useDebounce(search, 300);

  const fetchProjects = useCallback(async () => {
    setIsLoading(true);
    setError('');
    try {
      const data = await projectService.getProjects({
        page,
        limit: PAGE_LIMIT,
        search: debouncedSearch,
        status: statusFilter,
      });
      setProjects(data.projects || []);
      setPagination(data.pagination || null);
    } catch (err) {
      setError(err.message || 'Failed to load projects.');
    } finally {
      setIsLoading(false);
    }
  }, [page, debouncedSearch, statusFilter]);

  useEffect(() => {
    fetchProjects();
  }, [fetchProjects]);

  const handleSearchChange = (event) => {
    setSearch(event.target.value);
    setPage(1);
  };

  const handleStatusChange = (event) => {
    setStatusFilter(event.target.value);
    setPage(1);
  };

  const clearFilters = () => {
    setSearch('');
    setStatusFilter('');
    setPage(1);
  };

  const openCreateModal = () => {
    setEditingProject(null);
    setFormModalOpen(true);
  };

  const openEditModal = (project) => {
    setEditingProject(project);
    setFormModalOpen(true);
  };

  const handleProjectSaved = (savedProject, action) => {
    toast.success(
      action === 'updated'
        ? `Updated project ${savedProject.key}`
        : `Created project ${savedProject.key}`
    );
    if (action === 'created' && page !== 1) {
      setPage(1);
    } else {
      fetchProjects();
    }
  };

  const confirmDelete = async () => {
    if (!deletingProject) return;
    setIsDeleting(true);
    setDeleteError('');
    try {
      await projectService.deleteProject(deletingProject._id);
      toast.success(`Deleted project ${deletingProject.key}`);
      setDeletingProject(null);
      if (projects.length === 1 && page > 1) {
        setPage((prev) => prev - 1);
      } else {
        fetchProjects();
      }
    } catch (err) {
      setDeleteError(err.message || 'Failed to delete project.');
    } finally {
      setIsDeleting(false);
    }
  };

  const canManage = (project) =>
    user?.role === 'admin' || String(project.owner?._id) === String(user?.id);

  const hasActiveFilters = Boolean(search.trim() || statusFilter);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            Projects
          </h2>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Organize engineering initiatives, manage members, and track project deliverables.
          </p>
        </div>
        <Button leftIcon={Plus} onClick={openCreateModal}>
          New Project
        </Button>
      </div>

      <Card padding={false} className="p-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <Input
            placeholder="Search projects by name or key..."
            leftIcon={Search}
            value={search}
            onChange={handleSearchChange}
            className="sm:col-span-2"
          />
          <Select
            placeholder="All Statuses"
            value={statusFilter}
            onChange={handleStatusChange}
            options={[
              { value: 'active', label: 'Active' },
              { value: 'completed', label: 'Completed' },
              { value: 'archived', label: 'Archived' },
            ]}
          />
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
          <Button variant="outline" size="sm" leftIcon={RefreshCw} onClick={fetchProjects}>
            Retry
          </Button>
        </div>
      )}

      {isLoading ? (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
          <CardSkeleton />
          <CardSkeleton />
          <CardSkeleton />
        </div>
      ) : projects.length === 0 ? (
        <Card className="py-14 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-400">
            <FolderKanban className="h-6 w-6" />
          </div>
          <h3 className="mt-4 text-base font-semibold text-slate-900 dark:text-slate-100">
            {hasActiveFilters ? 'No projects match your filters' : 'No projects yet'}
          </h3>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            {hasActiveFilters
              ? 'Try clearing your search query or switching the status filter.'
              : 'Create your first project to organize tasks, bugs, and team members.'}
          </p>
          <div className="mt-5 flex justify-center gap-2.5">
            {hasActiveFilters ? (
              <Button variant="outline" onClick={clearFilters}>
                Clear Filters
              </Button>
            ) : (
              <Button leftIcon={Plus} onClick={openCreateModal}>
                Create Project
              </Button>
            )}
          </div>
        </Card>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
            {projects.map((project) => {
              const status = PROJECT_STATUS_META[project.status] || PROJECT_STATUS_META.active;
              const stats = project.taskStats || { total: 0, open: 0, completed: 0 };
              const progress =
                stats.total > 0 ? Math.round((stats.completed / stats.total) * 100) : 0;

              return (
                <Card
                  key={project._id}
                  className="flex h-full flex-col justify-between transition-shadow hover:shadow-sm"
                >
                  <div>
                    <CardHeader>
                      <Link
                        to={`/projects/${project._id}`}
                        className="group flex min-w-0 items-center gap-2.5"
                      >
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
                          <FolderKanban className="h-4.5 w-4.5" />
                        </div>
                        <div className="min-w-0">
                          <span className="text-[11px] font-semibold uppercase tracking-wider text-indigo-600">
                            {project.key}
                          </span>
                          <CardTitle className="truncate group-hover:text-indigo-700">
                            {project.name}
                          </CardTitle>
                        </div>
                      </Link>
                      <Badge variant={status.variant} dot>
                        {status.label}
                      </Badge>
                    </CardHeader>

                    <CardContent>
                      <CardDescription className="line-clamp-2 min-h-10">
                        {project.description || 'No description provided.'}
                      </CardDescription>

                      <div className="mt-4 space-y-1.5">
                        <div className="flex justify-between text-xs text-slate-500 dark:text-slate-400">
                          <span>
                            {stats.total > 0
                              ? `${stats.completed}/${stats.total} tasks done`
                              : 'No tasks tracked yet'}
                          </span>
                          <span className="font-semibold text-slate-700 dark:text-slate-200">
                            {progress}%
                          </span>
                        </div>
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                          <div
                            className="h-full rounded-full bg-indigo-600 dark:bg-indigo-500 transition-all"
                            style={{ width: `${progress}%` }}
                          />
                        </div>
                      </div>
                    </CardContent>
                  </div>

                  <div className="mt-5 flex items-center justify-between gap-2 border-t border-slate-100 pt-3.5 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="inline-flex items-center gap-1.5">
                        <Users className="h-3.5 w-3.5 text-slate-400" />
                        {project.members?.length || 0}
                      </span>
                      <span className="truncate">Owner: {project.owner?.name || 'Unknown'}</span>
                    </div>

                    <div className="flex items-center gap-1">
                      {canManage(project) && (
                        <>
                          <button
                            type="button"
                            onClick={() => openEditModal(project)}
                            title="Edit project"
                            aria-label={`Edit ${project.name}`}
                            className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100 hover:text-indigo-600 cursor-pointer"
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setDeleteError('');
                              setDeletingProject(project);
                            }}
                            title="Delete project"
                            aria-label={`Delete ${project.name}`}
                            className="rounded-md p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </>
                      )}
                      <Link
                        to={`/projects/${project._id}`}
                        className="ml-1 font-semibold text-indigo-600 hover:text-indigo-700"
                      >
                        Open →
                      </Link>
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>

          <Pagination pagination={pagination} onPageChange={setPage} />
        </>
      )}

      <ProjectFormModal
        isOpen={formModalOpen}
        onClose={() => setFormModalOpen(false)}
        project={editingProject}
        onSaved={handleProjectSaved}
      />

      <ConfirmModal
        isOpen={Boolean(deletingProject)}
        onClose={() => setDeletingProject(null)}
        onConfirm={confirmDelete}
        title={`Delete ${deletingProject?.key || 'Project'}`}
        message={`Are you sure you want to delete "${deletingProject?.name}"? All tasks, comments, and activity logs in this project will be permanently removed.`}
        confirmLabel="Delete Project"
        loading={isDeleting}
        error={deleteError}
      />
    </div>
  );
}
