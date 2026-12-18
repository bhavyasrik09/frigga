import { useEffect, useState } from 'react';
import { AlertCircle } from 'lucide-react';
import { projectService } from '../../services/projectService';
import { Button, Input, Modal, Select, Textarea } from '../ui';

const KEY_REGEX = /^[A-Z][A-Z0-9]{1,9}$/;

function toDateInputValue(isoDate) {
  if (!isoDate) return '';
  return String(isoDate).slice(0, 10);
}

function validateForm(values) {
  const errors = {};
  const name = values.name.trim();
  const key = values.key.trim().toUpperCase();

  if (!name) {
    errors.name = 'Project name is required.';
  } else if (name.length < 2 || name.length > 100) {
    errors.name = 'Project name must be between 2 and 100 characters.';
  }

  if (!key) {
    errors.key = 'Project key is required.';
  } else if (!KEY_REGEX.test(key)) {
    errors.key = 'Key must be 2-10 uppercase letters/numbers starting with a letter.';
  }

  if (values.description && values.description.length > 1000) {
    errors.description = 'Description cannot exceed 1000 characters.';
  }

  if (values.startDate && values.dueDate && values.dueDate < values.startDate) {
    errors.dueDate = 'Due date cannot be earlier than start date.';
  }

  return errors;
}

/**
 * Shared Create / Edit Project modal backed by POST /api/projects and PUT /api/projects/:id.
 */
export default function ProjectFormModal({ isOpen, onClose, project = null, onSaved }) {
  const isEditing = Boolean(project?._id);

  const [form, setForm] = useState({
    name: '',
    key: '',
    description: '',
    status: 'active',
    startDate: '',
    dueDate: '',
  });
  const [fieldErrors, setFieldErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setForm({
      name: project?.name || '',
      key: project?.key || '',
      description: project?.description || '',
      status: project?.status || 'active',
      startDate: toDateInputValue(project?.startDate),
      dueDate: toDateInputValue(project?.dueDate),
    });
    setFieldErrors({});
    setServerError('');
  }, [isOpen, project]);

  const handleChange = (field) => (event) => {
    const raw = event.target.value;
    const value = field === 'key' ? raw.toUpperCase() : raw;
    setForm((prev) => ({ ...prev, [field]: value }));
    if (fieldErrors[field]) setFieldErrors((prev) => ({ ...prev, [field]: '' }));
    if (serverError) setServerError('');
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const errors = validateForm(form);
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    setIsSubmitting(true);
    setServerError('');
    setFieldErrors({});

    const payload = {
      name: form.name.trim(),
      key: form.key.trim().toUpperCase(),
      description: form.description.trim(),
      status: form.status,
      startDate: form.startDate || null,
      dueDate: form.dueDate || null,
    };

    try {
      const saved = isEditing
        ? await projectService.updateProject(project._id, payload)
        : await projectService.createProject(payload);
      onSaved?.(saved, isEditing ? 'updated' : 'created');
      onClose?.();
    } catch (error) {
      setServerError(error.message || 'Failed to save project.');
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
      title={isEditing ? `Edit Project (${project.key})` : 'Create New Project'}
      description={
        isEditing
          ? 'Update project details, timeline, or status.'
          : 'Create a project workspace. You will be assigned as the project owner.'
      }
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button type="submit" form="project-form" loading={isSubmitting}>
            {isEditing ? 'Save Changes' : 'Create Project'}
          </Button>
        </>
      }
    >
      <form id="project-form" onSubmit={handleSubmit} noValidate className="space-y-4">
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
          label="Project Name"
          placeholder="e.g., Customer Billing Portal"
          value={form.name}
          onChange={handleChange('name')}
          error={fieldErrors.name}
          disabled={isSubmitting}
          required
        />

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Input
            label="Project Key"
            placeholder="e.g., CBP"
            helperText="2–10 uppercase characters (e.g., DTRK)"
            value={form.key}
            onChange={handleChange('key')}
            error={fieldErrors.key}
            disabled={isSubmitting}
            maxLength={10}
            required
          />
          <Select
            label="Status"
            value={form.status}
            onChange={handleChange('status')}
            disabled={isSubmitting}
            options={[
              { value: 'active', label: 'Active' },
              { value: 'completed', label: 'Completed' },
              { value: 'archived', label: 'Archived' },
            ]}
          />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Input
            label="Start Date"
            type="date"
            value={form.startDate}
            onChange={handleChange('startDate')}
            error={fieldErrors.startDate}
            disabled={isSubmitting}
          />
          <Input
            label="Due Date"
            type="date"
            value={form.dueDate}
            onChange={handleChange('dueDate')}
            error={fieldErrors.dueDate}
            disabled={isSubmitting}
          />
        </div>

        <Textarea
          label="Description"
          rows={3}
          placeholder="Describe project goals, scope, and deliverables..."
          value={form.description}
          onChange={handleChange('description')}
          error={fieldErrors.description}
          disabled={isSubmitting}
        />
      </form>
    </Modal>
  );
}

