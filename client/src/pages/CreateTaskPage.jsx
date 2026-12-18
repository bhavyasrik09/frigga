import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, ArrowLeft } from 'lucide-react';
import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Input,
  Select,
  Textarea,
} from '../components/ui';
import { projectService } from '../services/projectService';
import { taskService } from '../services/taskService';

export default function CreateTaskPage() {
  const navigate = useNavigate();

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
  });
  const [fieldErrors, setFieldErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    projectService
      .getProjects({ limit: 50 })
      .then((data) => {
        const list = data.projects || [];
        setProjects(list);
        if (list.length > 0) {
          setForm((prev) => ({ ...prev, project: prev.project || list[0]._id }));
        }
      })
      .catch(() => setProjects([]));
  }, []);

  const selectedProject = useMemo(
    () => projects.find((p) => String(p._id) === String(form.project)) || null,
    [projects, form.project]
  );

  const memberOptions = (selectedProject?.members || []).map((m) => ({
    value: m._id,
    label: `${m.name} (${m.email})`,
  }));

  const handleChange = (field) => (event) => {
    const value = event.target.value;
    setForm((prev) => ({
      ...prev,
      [field]: value,
      ...(field === 'project' ? { assignedTo: '' } : {}),
    }));
    if (fieldErrors[field]) setFieldErrors((prev) => ({ ...prev, [field]: '' }));
    if (serverError) setServerError('');
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const errors = {};
    if (!form.title.trim() || form.title.trim().length < 3) {
      errors.title = 'Task title must be at least 3 characters.';
    }
    if (!form.project) {
      errors.project = 'Please select a project.';
    }
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    setIsSubmitting(true);
    setServerError('');
    setFieldErrors({});

    const labels = form.labelsText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 10);

    try {
      const created = await taskService.createTask({
        title: form.title.trim(),
        project: form.project,
        type: form.type,
        status: form.status,
        priority: form.priority,
        assignedTo: form.assignedTo || null,
        dueDate: form.dueDate || null,
        labels,
        description: form.description.trim(),
      });
      navigate(`/tasks/${created._id}`, { replace: true });
    } catch (err) {
      setServerError(err.message || 'Failed to create task.');
      if (err.fieldErrors) setFieldErrors(err.fieldErrors);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <Link
          to="/tasks"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-indigo-600"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Back to Tasks & Issues
        </Link>
        <h2 className="mt-2 text-xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
          Create New Task
        </h2>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Create a task or feature work item stored in MongoDB.
        </p>
      </div>

      <Card>
        <CardHeader>
          <div>
            <CardTitle>Task Details</CardTitle>
            <CardDescription>Assign a project, priority, workflow status, and owner</CardDescription>
          </div>
        </CardHeader>
        <CardContent>
          {serverError && (
            <div
              role="alert"
              className="mb-4 flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{serverError}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            <Input
              label="Task Title"
              placeholder="e.g., Add keyboard shortcut help dialog"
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
                disabled={isSubmitting || projects.length === 0}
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
                options={memberOptions}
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
                placeholder="e.g., sprint-4, frontend"
                value={form.labelsText}
                onChange={handleChange('labelsText')}
                disabled={isSubmitting}
              />
            </div>

            <Textarea
              label="Description"
              rows={5}
              placeholder="Write clear acceptance criteria and technical details..."
              value={form.description}
              onChange={handleChange('description')}
              disabled={isSubmitting}
            />

            <div className="flex items-center justify-end gap-3 border-t border-slate-100 pt-4">
              <Link to="/tasks">
                <Button variant="outline" disabled={isSubmitting}>
                  Cancel
                </Button>
              </Link>
              <Button type="submit" loading={isSubmitting}>
                Create Task
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
