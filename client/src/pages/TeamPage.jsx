import { useCallback, useEffect, useMemo, useState } from 'react';
import { AlertCircle, Mail, RefreshCw, Search, ShieldCheck, Users } from 'lucide-react';
import {
  Avatar,
  Badge,
  Button,
  Card,
  Input,
  LoadingState,
  Select,
} from '../components/ui';
import useDebounce from '../hooks/useDebounce';
import { userService } from '../services/userService';
import { ROLE_META } from '../utils/constants';

export default function TeamPage() {
  const [users, setUsers] = useState([]);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  const debouncedSearch = useDebounce(search, 300);

  const fetchUsers = useCallback(async () => {
    setIsLoading(true);
    setError('');
    try {
      const list = await userService.getUsers(debouncedSearch);
      setUsers(list || []);
    } catch (err) {
      setError(err.message || 'Failed to load team directory.');
    } finally {
      setIsLoading(false);
    }
  }, [debouncedSearch]);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  const filteredUsers = useMemo(() => {
    if (!roleFilter) return users;
    return users.filter((member) => member.role === roleFilter);
  }, [users, roleFilter]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            Team Directory
          </h2>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Registered engineers and collaborators available for project membership and task assignment.
          </p>
        </div>
        <Button variant="outline" size="sm" leftIcon={RefreshCw} onClick={fetchUsers}>
          Refresh Directory
        </Button>
      </div>

      <Card padding={false} className="p-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <Input
            placeholder="Search team members by name or email..."
            leftIcon={Search}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="sm:col-span-2"
          />
          <Select
            placeholder="All Roles"
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            options={[
              { value: 'admin', label: 'Admin' },
              { value: 'manager', label: 'Manager' },
              { value: 'developer', label: 'Developer' },
            ]}
          />
        </div>
      </Card>

      {error && (
        <div
          role="alert"
          className="flex flex-col gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 sm:flex-row sm:items-center sm:justify-between dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-300"
        >
          <div className="flex items-center gap-2">
            <AlertCircle className="h-4.5 w-4.5 shrink-0" />
            <span>{error}</span>
          </div>
          <Button variant="outline" size="sm" onClick={fetchUsers}>
            Retry
          </Button>
        </div>
      )}

      {isLoading ? (
        <LoadingState label="Loading team members..." />
      ) : filteredUsers.length === 0 ? (
        <Card className="py-12 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-400">
            <Users className="h-6 w-6" />
          </div>
          <h3 className="mt-4 text-base font-semibold text-slate-900 dark:text-slate-100">
            No matching team members
          </h3>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Try clearing your search or role filter.
          </p>
        </Card>
      ) : (
        <Card padding={false} className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-100 bg-slate-50/70 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:border-slate-800 dark:bg-slate-800/60 dark:text-slate-400">
                <tr>
                  <th className="px-5 py-3.5">Member</th>
                  <th className="px-5 py-3.5">Role</th>
                  <th className="px-5 py-3.5">Joined</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredUsers.map((member) => {
                  const role = ROLE_META[member.role] || ROLE_META.developer;
                  return (
                    <tr
                      key={member.id}
                      className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40"
                    >
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          <Avatar initials="" name={member.name} size="md" />
                          <div>
                            <p className="font-semibold text-slate-900 dark:text-slate-100">
                              {member.name}
                            </p>
                            <p className="flex items-center gap-1 text-xs text-slate-400">
                              <Mail className="h-3 w-3" />
                              {member.email}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-4">
                        <Badge variant={role.variant}>
                          <ShieldCheck className="h-3 w-3" />
                          {role.label}
                        </Badge>
                      </td>
                      <td className="px-5 py-4 text-xs text-slate-500 dark:text-slate-400">
                        {member.createdAt
                          ? new Date(member.createdAt).toLocaleDateString()
                          : '—'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </div>
  );
}
