import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  closestCorners,
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import { sortableKeyboardCoordinates } from '@dnd-kit/sortable';
import { AlertCircle, Columns3, Plus, RefreshCw } from 'lucide-react';
import { Link, useOutletContext } from 'react-router-dom';
import KanbanColumn from '../components/kanban/KanbanColumn';
import { KanbanCardPreview } from '../components/kanban/KanbanCard';
import { Button, Card, LoadingState, Select } from '../components/ui';
import useToast from '../hooks/useToast';
import { projectService } from '../services/projectService';
import { taskService } from '../services/taskService';

const KANBAN_COLUMNS = [
  { id: 'todo', title: 'To Do' },
  { id: 'in_progress', title: 'In Progress' },
  { id: 'in_review', title: 'In Review' },
  { id: 'done', title: 'Done' },
];

const VALID_STATUS_IDS = new Set(KANBAN_COLUMNS.map((c) => c.id));

export default function KanbanPage() {
  const { openCreateTaskModal, taskVersion } = useOutletContext() || {};
  const toast = useToast();

  const [tasks, setTasks] = useState([]);
  const [projects, setProjects] = useState([]);
  const [projectFilter, setProjectFilter] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('');

  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [dragError, setDragError] = useState('');
  const [activeTask, setActiveTask] = useState(null);
  const [savingTaskId, setSavingTaskId] = useState('');

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 6 },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  useEffect(() => {
    projectService
      .getProjects({ limit: 50 })
      .then((data) => setProjects(data.projects || []))
      .catch(() => setProjects([]));
  }, []);

  const fetchTasks = useCallback(async () => {
    setIsLoading(true);
    setError('');
    try {
      const data = await taskService.getTasks({
        limit: 50,
        project: projectFilter,
        priority: priorityFilter,
      });
      setTasks(data.tasks || []);
    } catch (err) {
      setError(err.message || 'Failed to load Kanban tasks.');
    } finally {
      setIsLoading(false);
    }
  }, [projectFilter, priorityFilter, taskVersion]);

  useEffect(() => {
    fetchTasks();
  }, [fetchTasks]);

  const tasksByColumn = useMemo(() => {
    const grouped = {
      todo: [],
      in_progress: [],
      in_review: [],
      done: [],
    };
    for (const task of tasks) {
      if (grouped[task.status]) {
        grouped[task.status].push(task);
      }
    }
    return grouped;
  }, [tasks]);

  const handleDragStart = ({ active }) => {
    const found = tasks.find((t) => t._id === active.id) || null;
    setActiveTask(found);
    setDragError('');
  };

  const handleDragEnd = async ({ active, over }) => {
    setActiveTask(null);
    if (!over) return;

    const draggedTask = tasks.find((t) => t._id === active.id);
    if (!draggedTask) return;

    let targetStatus = null;
    if (VALID_STATUS_IDS.has(String(over.id))) {
      targetStatus = String(over.id);
    } else if (over.data?.current?.status && VALID_STATUS_IDS.has(over.data.current.status)) {
      targetStatus = over.data.current.status;
    } else {
      const overTask = tasks.find((t) => t._id === over.id);
      if (overTask) targetStatus = overTask.status;
    }

    if (!targetStatus || targetStatus === draggedTask.status) {
      return;
    }

    const previousTasks = tasks;
    setSavingTaskId(draggedTask._id);
    setDragError('');

    // Optimistically move card to the destination column
    setTasks((prev) =>
      prev.map((t) => (t._id === draggedTask._id ? { ...t, status: targetStatus } : t))
    );

    try {
      const updated = await taskService.updateTaskStatus(draggedTask._id, targetStatus);
      setTasks((prev) => prev.map((t) => (t._id === updated._id ? updated : t)));
      toast.success(`${draggedTask.taskKey} moved to ${targetStatus.replace('_', ' ')}`);
    } catch (err) {
      // Restore previous board state if backend persistence fails
      setTasks(previousTasks);
      const msg =
        err.message ||
        `Failed to move ${draggedTask.taskKey}. Restored its previous status.`;
      setDragError(msg);
      toast.error(msg);
    } finally {
      setSavingTaskId('');
    }
  };

  const handleDragCancel = () => {
    setActiveTask(null);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
              Kanban Board
            </h2>
            <Columns3 className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
          </div>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Drag tasks across status columns to update progress in MongoDB.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link to="/tasks">
            <Button variant="outline">List View</Button>
          </Link>
          <Button leftIcon={Plus} onClick={openCreateTaskModal}>
            New Task
          </Button>
        </div>
      </div>

      <Card padding={false} className="p-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <Select
            label="Filter by Project"
            placeholder="All Projects"
            value={projectFilter}
            onChange={(e) => setProjectFilter(e.target.value)}
            options={projects.map((p) => ({ value: p._id, label: `${p.key} — ${p.name}` }))}
            className="sm:w-64"
          />
          <Select
            label="Filter by Priority"
            placeholder="All Priorities"
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
            options={[
              { value: 'low', label: 'Low' },
              { value: 'medium', label: 'Medium' },
              { value: 'high', label: 'High' },
              { value: 'critical', label: 'Critical' },
            ]}
            className="sm:w-52"
          />
          {(projectFilter || priorityFilter) && (
            <Button
              variant="ghost"
              size="md"
              onClick={() => {
                setProjectFilter('');
                setPriorityFilter('');
              }}
            >
              Reset Filters
            </Button>
          )}
        </div>
      </Card>

      {dragError && (
        <div
          role="alert"
          className="flex items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
        >
          <div className="flex items-center gap-2">
            <AlertCircle className="h-4.5 w-4.5 shrink-0" />
            <span>{dragError}</span>
          </div>
          <Button variant="ghost" size="sm" onClick={() => setDragError('')}>
            Dismiss
          </Button>
        </div>
      )}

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
        <LoadingState label="Loading Kanban board..." />
      ) : (
        <DndContext
          sensors={sensors}
          collisionDetection={closestCorners}
          onDragStart={handleDragStart}
          onDragEnd={handleDragEnd}
          onDragCancel={handleDragCancel}
        >
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
            {KANBAN_COLUMNS.map((column) => (
              <KanbanColumn
                key={column.id}
                column={column}
                tasks={tasksByColumn[column.id] || []}
                savingTaskId={savingTaskId}
              />
            ))}
          </div>

          <DragOverlay>
            {activeTask ? <KanbanCardPreview task={activeTask} isDraggingOverlay /> : null}
          </DragOverlay>
        </DndContext>
      )}
    </div>
  );
}

