import { useDroppable } from '@dnd-kit/core';
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable';
import KanbanCard from './KanbanCard';

const COLUMN_ACCENTS = {
  todo: 'bg-slate-400',
  in_progress: 'bg-indigo-600',
  in_review: 'bg-amber-500',
  done: 'bg-emerald-500',
};

/**
 * Droppable Kanban status column holding sortable task cards.
 */
export default function KanbanColumn({ column, tasks, savingTaskId }) {
  const { setNodeRef, isOver } = useDroppable({
    id: column.id,
    data: { status: column.id },
  });

  return (
    <div
      ref={setNodeRef}
      className={[
        'flex min-h-[24rem] flex-col rounded-2xl border p-3.5 transition-colors',
        isOver
          ? 'border-indigo-300 bg-indigo-50/50 ring-2 ring-indigo-500/20 dark:border-indigo-500 dark:bg-indigo-950/30'
          : 'border-slate-200 bg-slate-100/70 dark:border-slate-800 dark:bg-slate-900/60',
      ].join(' ')}
    >
      <div className="mb-3 flex items-center justify-between px-1">
        <div className="flex items-center gap-2">
          <span
            className={`h-2.5 w-2.5 rounded-full ${COLUMN_ACCENTS[column.id] || 'bg-slate-400'}`}
            aria-hidden="true"
          />
          <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-100">
            {column.title}
          </h3>
        </div>
        <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-white px-1.5 text-xs font-semibold text-slate-600 ring-1 ring-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:ring-slate-700">
          {tasks.length}
        </span>
      </div>

      <SortableContext items={tasks.map((t) => t._id)} strategy={verticalListSortingStrategy}>
        <div className="flex flex-1 flex-col gap-3">
          {tasks.length === 0 ? (
            <div className="flex flex-1 items-center justify-center rounded-xl border border-dashed border-slate-300/80 bg-white/50 p-4 text-center text-xs text-slate-400 dark:border-slate-700 dark:bg-slate-900/40 dark:text-slate-500">
              Drop tasks here
            </div>
          ) : (
            tasks.map((task) => (
              <KanbanCard
                key={task._id}
                task={task}
                isSaving={savingTaskId === task._id}
              />
            ))
          )}
        </div>
      </SortableContext>
    </div>
  );
}

