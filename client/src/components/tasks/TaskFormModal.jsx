import { useEffect, useMemo, useState } from 'react';
import { AlertCircle } from 'lucide-react';
import { projectService } from '../../services/projectService';
import { taskService } from '../../services/taskService';
import { Button, Input, Modal, Select, Textarea } from '../ui';

function toDateInputValue(isoDate) {
  if (!isoDate) return '';
  return String(isoDate).slice(0, 10);
}

function validateTaskForm(values) {
  const errors = {};
  const title = values.title.trim();

  if (!title) {
    errors.title = 'Task title is required.';
  } else if (title.length < 3 || title.length > 160) {
    errors.title = 'Task title must be between 3 and 160 characters.';
  }

  if (!values.project) {
    errors.project = 'Please select a project.';
  }

  return errors;
}

/**
 * Shared Create / Edit Task modal backed by POST /api/tasks and PUT /api/tasks/:id.
 */
export default function TaskFormModal({
  isOpen,
  onClose,
  task = null,
  defaultProjectId = '',
  onSaved,
}) {
  const isEditing = Boolean(task?._id);

  const [projects, setProjects] = useState([]);
  const [form, setForm] = useState({
    title: '',
    project: '',
    type: 'task',
    status: 'todo',
    priority: 'medium',
    assignedTo: '',
    dueDate: '',
    labelsText: '',
    description: '',
    environment: '',
    stepsToReproduce: '',
  });
  const [fieldErrors, setFieldErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!isOpen) return;

    projectService
      .getProjects({ limit: 50 })
      .then((data) => {
        const list = data.projects || [];
        setProjects(list);
        if (!isEditing) {
          setForm((prev) => ({
            ...prev,
            project: prev.project || defaultProjectId || list[0]?._id || '',
          }));
        }
      })
      .catch(() => setProjects([]));
  }, [isOpen, isEditing, defaultProjectId]);

  useEffect(() => {
    if (!isOpen) return;
    setForm({
      title: task?.title || '',
      project: task?.project?._id || task?.project || defaultProjectId || '',
      type: task?.type || 'task',
      status: task?.status || 'todo',
      priority: task?.priority || 'medium',
      assignedTo: task?.assignedTo?._id || task?.assignedTo || '',
      dueDate: toDateInputValue(task?.dueDate),
      labelsText: Array.isArray(task?.labels) ? task.labels.join(', ') : '',
      description: task?.description || '',
      environment: task?.environment || '',
      stepsToReproduce: task?.stepsToReproduce || '',
    });
    setFieldErrors({});
    setServerError('');
  }, [isOpen, task, defaultProjectId]);

  const selectedProject = useMemo(
    () => projects.find((p) => String(p._id) === String(form.project)) || null,
    [projects, form.project]
  );

  const assigneeOptions = useMemo(() => {
    const members = selectedProject?.members || task?.project?.members || [];
    return members.map((m) => ({
      value: m._id,
      label: `${m.name} (${m.email})`,
    }));
  }, [selectedProject, task]);

  const handleChange = (field) => (event) => {
    const value = event.target.value;
    setForm((prev) => {
      const next = { ...prev, [field]: value };
      if (field === 'project') {
        next.assignedTo = '';
      }
      return next;
    });
    if (fieldErrors[field]) setFieldErrors((prev) => ({ ...prev, [field]: '' }));
    if (serverError) setServerError('');
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const errors = validateTaskForm(form);
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    setIsSubmitting(true);
    setServerError('');
    setFieldErrors({});

    const labels = form.labelsText
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean)
      .slice(0, 10);

    const payload = {
      title: form.title.trim(),
      description: form.description.trim(),
      type: form.type,
      status: form.status,
      priority: form.priority,
      assignedTo: form.assignedTo || null,
      dueDate: form.dueDate || null,
      labels,
      environment: form.type === 'bug' ? form.environment.trim() : '',
      stepsToReproduce: form.type === 'bug' ? form.stepsToReproduce.trim() : '',
    };

    if (!isEditing) {
      payload.project = form.project;
    }

    try {
      const saved = isEditing
        ? await taskService.updateTask(task._id, payload)
        : await taskService.createTask(payload);
      onSaved?.(saved, isEditing ? 'updated' : 'created');
      onClose?.();
    } catch (error) {
      setServerError(error.message || 'Failed to save task.');
      if (error.fieldErrors && Object.keys(error.fieldErrors).length > 0) {
        setFieldErrors(error.fieldErrors);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={isSubmitting ? undefined : onClose}
      title={isEditing ? `Edit ${task.taskKey}` : 'Create New Task'}
      description={
        isEditing
          ? 'Update task details, assignment, priority, or status.'
          : 'Create a tracked task, feature, or bug inside a project.'
      }
      size="lg"
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button type="submit" form="task-form-modal" loading={isSubmitting}>
            {isEditing ? 'Save Changes' : 'Create Task'}
          </Button>
        </>
      }
    >
      <form id="task-form-modal" onSubmit={handleSubmit} noValidate className="space-y-4">
        {serverError && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{serverError}</span>
          </div>
        )}

        <Input
          label="Task Title"
          placeholder="e.g., Add keyboard shortcut for quick issue search"
          value={form.title}
          onChange={handleChange('title')}
          error={fieldErrors.title}
          disabled={isSubmitting}
          required
        />

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Select
            label="Project"
            placeholder={projects.length ? 'Select project...' : 'Create a project first'}
            value={form.project}
            onChange={handleChange('project')}
            error={fieldErrors.project}
            disabled={isSubmitting || isEditing || projects.length === 0}
            options={projects.map((p) => ({
              value: p._id,
              label: `${p.key} — ${p.name}`,
            }))}
            required
          />
          <Select
            label="Issue Type"
            value={form.type}
            onChange={handleChange('type')}
            disabled={isSubmitting}
            options={[
              { value: 'task', label: 'Task' },
              { value: 'feature', label: 'Feature' },
              { value: 'bug', label: 'Bug' },
            ]}
          />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <Select
            label="Status"
            value={form.status}
            onChange={handleChange('status')}
            disabled={isSubmitting}
            options={[
              { value: 'todo', label: 'To Do' },
              { value: 'in_progress', label: 'In Progress' },
              { value: 'in_review', label: 'In Review' },
              { value: 'done', label: 'Done' },
            ]}
          />
          <Select
            label="Priority"
            value={form.priority}
            onChange={handleChange('priority')}
            disabled={isSubmitting}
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
            value={form.assignedTo}
            onChange={handleChange('assignedTo')}
            disabled={isSubmitting || !form.project}
            options={assigneeOptions}
          />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Input
            label="Due Date"
            type="date"
            value={form.dueDate}
            onChange={handleChange('dueDate')}
            disabled={isSubmitting}
          />
          <Input
            label="Labels"
            placeholder="e.g., frontend, ui, api"
            helperText="Comma-separated (up to 10)"
            value={form.labelsText}
            onChange={handleChange('labelsText')}
            disabled={isSubmitting}
          />
        </div>

        <Textarea
          label="Description"
          rows={3}
          placeholder="Outline acceptance criteria, technical context, or implementation notes..."
          value={form.description}
          onChange={handleChange('description')}
          disabled={isSubmitting}
        />

        {form.type === 'bug' && (
          <div className="space-y-4 rounded-xl border border-rose-100 bg-rose-50/40 p-4">
            <Input
              label="Environment"
              placeholder="e.g., Chrome 131 / Windows 11"
              value={form.environment}
              onChange={handleChange('environment')}
              disabled={isSubmitting}
            />
            <Textarea
              label="Steps to Reproduce"
              rows={3}
              placeholder={'1. Open...\n2. Click...\n3. Observe...'}
              value={form.stepsToReproduce}
              onChange={handleChange('stepsToReproduce')}
              disabled={isSubmitting}
            />
          </div>
        )}
      </form>
    </Modal>
  );
}

