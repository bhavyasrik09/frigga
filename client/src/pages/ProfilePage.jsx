import { Calendar, LogOut, Mail, Moon, Shield, Sun } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import {
  Avatar,
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Input,
} from '../components/ui';
import useAuth from '../hooks/useAuth';
import useTheme from '../hooks/useTheme';
import { ROLE_META } from '../utils/constants';

export default function ProfilePage() {
  const { user, logout } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const navigate = useNavigate();

  const roleMeta = ROLE_META[user?.role] || ROLE_META.developer;
  const joinedDate = user?.createdAt
    ? new Date(user.createdAt).toLocaleDateString(undefined, {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
      })
    : 'Recently';

  const handleLogout = () => {
    logout();
    navigate('/login', { replace: true });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            Profile & Settings
          </h2>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Authenticated account details retrieved from `/api/auth/me`.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <Button
            variant="outline"
            leftIcon={isDark ? Sun : Moon}
            onClick={toggleTheme}
          >
            {isDark ? 'Light Theme' : 'Dark Theme'}
          </Button>
          <Button variant="outline" leftIcon={LogOut} onClick={handleLogout}>
            Sign Out
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card>
          <CardContent className="mt-0 flex flex-col items-center text-center">
            <Avatar initials="" name={user?.name || ''} size="lg" />
            <h3 className="mt-4 text-lg font-bold text-slate-900 dark:text-slate-100">
              {user?.name}
            </h3>
            <p className="text-sm text-slate-500 dark:text-slate-400">{user?.email}</p>
            <div className="mt-3 flex items-center gap-2">
              <Badge variant={roleMeta.variant}>
                <Shield className="h-3 w-3" />
                {roleMeta.label}
              </Badge>
              <Badge variant="success" dot>
                Authenticated
              </Badge>
            </div>
            <div className="mt-5 w-full space-y-2 border-t border-slate-100 pt-4 text-left text-xs text-slate-500">
              <div className="flex items-center gap-2">
                <Mail className="h-3.5 w-3.5 text-slate-400" />
                <span className="truncate">{user?.email}</span>
              </div>
              <div className="flex items-center gap-2">
                <Calendar className="h-3.5 w-3.5 text-slate-400" />
                <span>Joined {joinedDate}</span>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader>
            <div>
              <CardTitle>Account Details</CardTitle>
              <CardDescription>
                Read-only view of your current authenticated session profile
              </CardDescription>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Input label="Full Name" value={user?.name || ''} readOnly disabled />
              <Input label="Role" value={roleMeta.label} readOnly disabled />
            </div>
            <Input label="Email Address" type="email" value={user?.email || ''} readOnly disabled />
            <Input
              label="User ID"
              value={user?.id || ''}
              readOnly
              disabled
              helperText="Profile editing endpoints will be added in a later phase."
            />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
