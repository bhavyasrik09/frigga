import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { AlertCircle, Bug } from 'lucide-react';
import {
  Badge,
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

export default function BugReportPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const initialProjectId = searchParams.get('projectId') || '';

  const [projects, setProjects] = useState([]);
  const [form, setForm] = useState({
    title: '',
    project: initialProjectId,
    priority: 'high',
    assignedTo: '',
    environment: '',
    description: '',
    stepsToReproduce: '',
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
        if (!initialProjectId && list.length > 0) {
          setForm((prev) => ({ ...prev, project: prev.project || list[0]._id }));
        }
      })
      .catch(() => setProjects([]));
  }, [initialProjectId]);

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
      errors.title = 'Bug title must be at least 3 characters.';
    }
    if (!form.project) {
      errors.project = 'Please select the related project.';
    }
    if (!form.stepsToReproduce.trim()) {
      errors.stepsToReproduce = 'Please provide reproduction steps.';
    }
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    setIsSubmitting(true);
    setServerError('');
    setFieldErrors({});

    try {
      const createdBug = await taskService.createTask({
        title: form.title.trim(),
        description: form.description.trim(),
        project: form.project,
        type: 'bug',
        priority: form.priority,
        status: 'todo',
        assignedTo: form.assignedTo || null,
        environment: form.environment.trim(),
        stepsToReproduce: form.stepsToReproduce.trim(),
        labels: ['bug'],
      });
      navigate(`/tasks/${createdBug._id}`, { replace: true });
    } catch (err) {
      setServerError(err.message || 'Failed to submit bug report.');
      if (err.fieldErrors) setFieldErrors(err.fieldErrors);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <div className="flex items-center gap-2">
          <h2 className="text-xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            Report a Bug
          </h2>
          <Badge variant="danger" dot>
            type = bug
          </Badge>
        </div>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Capture reproducible steps, environment details, and severity directly in MongoDB.
        </p>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-rose-50 text-rose-600">
              <Bug className="h-4.5 w-4.5" />
            </div>
            <div>
              <CardTitle>Bug Details</CardTitle>
              <CardDescription>
                Submitted reports create a tracked issue with type=&quot;bug&quot;
              </CardDescription>
            </div>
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
              label="Bug Title"
              placeholder="e.g., Search filter resets when priority dropdown changes"
              value={form.title}
              onChange={handleChange('title')}
              error={fieldErrors.title}
              disabled={isSubmitting}
              required
            />

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <Select
                label="Related Project"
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
                label="Severity / Priority"
                value={form.priority}
                onChange={handleChange('priority')}
                disabled={isSubmitting}
                options={[
                  { value: 'low', label: 'Low — Minor cosmetic' },
                  { value: 'medium', label: 'Medium — Workaround exists' },
                  { value: 'high', label: 'High — Broken workflow' },
                  { value: 'critical', label: 'Critical — Blocker / Crash' },
                ]}
              />

              <Select
                label="Assignee (Optional)"
                placeholder="Unassigned"
                value={form.assignedTo}
                onChange={handleChange('assignedTo')}
                disabled={isSubmitting || !form.project}
                options={memberOptions}
              />
            </div>

            <Input
              label="Environment (Optional)"
              placeholder="e.g., Chrome 131 / Windows 11"
              value={form.environment}
              onChange={handleChange('environment')}
              disabled={isSubmitting}
            />

            <Textarea
              label="Description"
              rows={3}
              placeholder="Summarize what went wrong and the expected vs. actual behavior..."
              value={form.description}
              onChange={handleChange('description')}
              disabled={isSubmitting}
            />

            <Textarea
              label="Reproduction Steps"
              rows={4}
              placeholder={'1. Open...\n2. Click...\n3. Observe error...'}
              value={form.stepsToReproduce}
              onChange={handleChange('stepsToReproduce')}
              error={fieldErrors.stepsToReproduce}
              disabled={isSubmitting}
              required
            />

            <div className="flex items-center justify-end gap-3 border-t border-slate-100 pt-4">
              <Link to="/tasks">
                <Button variant="outline" disabled={isSubmitting}>
                  Cancel
                </Button>
              </Link>
              <Button type="submit" variant="danger" leftIcon={Bug} loading={isSubmitting}>
                Submit Bug Report
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
