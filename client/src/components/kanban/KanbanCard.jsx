import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { GripVertical } from 'lucide-react';
import { Link } from 'react-router-dom';
import { PRIORITY_META, TYPE_META } from '../../utils/constants';
import { Avatar, Badge } from '../ui';

/**
 * Draggable Kanban task card displaying taskKey, title, type, priority, and assignee.
 */
export function KanbanCardPreview({ task, isDraggingOverlay = false }) {
  const typeMeta = TYPE_META[task.type] || TYPE_META.task;
  const priorityMeta = PRIORITY_META[task.priority] || PRIORITY_META.medium;

  return (
    <div
      className={[
        'rounded-xl border bg-white p-3.5 transition-shadow dark:bg-slate-900',
        isDraggingOverlay
          ? 'border-indigo-300 shadow-lg ring-2 ring-indigo-500/20 dark:border-indigo-500'
          : 'border-slate-200 shadow-xs hover:border-indigo-200 hover:shadow-sm dark:border-slate-800 dark:hover:border-indigo-700',
      ].join(' ')}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <GripVertical
            className="h-4 w-4 shrink-0 text-slate-300 dark:text-slate-600"
            aria-hidden="true"
          />
          <Link
            to={`/tasks/${task._id}`}
            className="truncate text-xs font-bold text-indigo-600 hover:underline dark:text-indigo-400"
          >
            {task.taskKey}
          </Link>
        </div>
        {task.project?.key && (
          <span className="shrink-0 rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-500 dark:bg-slate-800 dark:text-slate-400">
            {task.project.key}
          </span>
        )}
      </div>

      <Link
        to={`/tasks/${task._id}`}
        className="mt-2 block text-sm font-medium leading-snug text-slate-900 hover:text-indigo-700 line-clamp-2 dark:text-slate-100 dark:hover:text-indigo-400"
      >
        {task.title}
      </Link>

      <div className="mt-3 flex flex-wrap items-center gap-1.5">
        <Badge variant={typeMeta.variant}>{typeMeta.label}</Badge>
        <Badge variant={priorityMeta.variant}>{priorityMeta.label}</Badge>
      </div>

      <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-2.5 dark:border-slate-800">
        {task.assignedTo ? (
          <div className="flex items-center gap-2 min-w-0">
            <Avatar initials="" name={task.assignedTo.name} size="xs" />
            <span className="truncate text-xs text-slate-600 dark:text-slate-300">
              {task.assignedTo.name}
            </span>
          </div>
        ) : (
          <span className="text-xs text-slate-400">Unassigned</span>
        )}
      </div>
    </div>
  );
}

export default function KanbanCard({ task, isSaving = false }) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: task._id,
    data: { status: task.status },
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...attributes}
      {...listeners}
      className={[
        'touch-none cursor-grab active:cursor-grabbing',
        isDragging ? 'opacity-40' : '',
        isSaving ? 'opacity-70' : '',
      ].join(' ')}
    >
      <KanbanCardPreview task={task} />
    </div>
  );
}

