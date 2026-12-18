import { useState } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import Sidebar from '../components/navigation/Sidebar';
import Topbar from '../components/navigation/Topbar';
import TaskFormModal from '../components/tasks/TaskFormModal';
import Breadcrumbs from '../components/ui/Breadcrumbs';
import useToast from '../hooks/useToast';

function resolveRouteMeta(pathname) {
  if (pathname === '/dashboard') {
    return { title: 'Dashboard', breadcrumbs: [{ label: 'Dashboard' }] };
  }
  if (pathname === '/projects') {
    return { title: 'Projects', breadcrumbs: [{ label: 'Projects' }] };
  }
  if (pathname.startsWith('/projects/')) {
    return {
      title: 'Project Details',
      breadcrumbs: [
        { label: 'Projects', to: '/projects' },
        { label: 'Project Details' },
      ],
    };
  }
  if (pathname === '/tasks') {
    return { title: 'Tasks & Issues', breadcrumbs: [{ label: 'Tasks & Issues' }] };
  }
  if (pathname === '/kanban') {
    return { title: 'Kanban Board', breadcrumbs: [{ label: 'Kanban Board' }] };
  }
  if (pathname === '/tasks/new') {
    return {
      title: 'Create Task',
      breadcrumbs: [
        { label: 'Tasks & Issues', to: '/tasks' },
        { label: 'Create Task' },
      ],
    };
  }
  if (pathname.startsWith('/tasks/')) {
    return {
      title: 'Task Details',
      breadcrumbs: [
        { label: 'Tasks & Issues', to: '/tasks' },
        { label: 'Task Details' },
      ],
    };
  }
  if (pathname === '/bug-report') {
    return {
      title: 'Report a Bug',
      breadcrumbs: [
        { label: 'Tasks & Issues', to: '/tasks' },
        { label: 'Bug Report' },
      ],
    };
  }
  if (pathname === '/team') {
    return { title: 'Team Directory', breadcrumbs: [{ label: 'Team' }] };
  }
  if (pathname === '/activity') {
    return { title: 'Activity History', breadcrumbs: [{ label: 'Activity' }] };
  }
  if (pathname === '/profile') {
    return { title: 'Profile & Settings', breadcrumbs: [{ label: 'Profile' }] };
  }

  return { title: 'DevTrack', breadcrumbs: [] };
}

/**
 * Main SaaS shell layout combining Sidebar, Topbar, Breadcrumbs, and quick-create Task modal.
 */
export default function AppLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [quickCreateOpen, setQuickCreateOpen] = useState(false);
  const [taskVersion, setTaskVersion] = useState(0);
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const toast = useToast();
  const { title, breadcrumbs } = resolveRouteMeta(pathname);

  const handleQuickTaskSaved = (createdTask) => {
    setTaskVersion((prev) => prev + 1);
    toast.success(`Created ${createdTask.taskKey}`);
    if (pathname !== '/tasks' && pathname !== '/kanban' && !pathname.startsWith('/projects/')) {
      navigate(`/tasks/${createdTask._id}`);
    }
  };

  return (
    <div className="min-h-screen overflow-x-hidden bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      <div className="flex min-h-screen flex-col lg:pl-64">
        <Topbar
          title={title}
          onOpenMenu={() => setSidebarOpen(true)}
          onOpenQuickCreate={() => setQuickCreateOpen(true)}
        />

        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-7xl space-y-5">
            {breadcrumbs.length > 0 && <Breadcrumbs items={breadcrumbs} />}
            <Outlet
              context={{
                openCreateTaskModal: () => setQuickCreateOpen(true),
                taskVersion,
              }}
            />
          </div>
        </main>
      </div>

      <TaskFormModal
        isOpen={quickCreateOpen}
        onClose={() => setQuickCreateOpen(false)}
        onSaved={handleQuickTaskSaved}
      />
    </div>
  );
}
