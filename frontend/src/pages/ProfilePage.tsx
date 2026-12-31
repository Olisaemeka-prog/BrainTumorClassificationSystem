import { useState } from 'react';
import { LogOut, RefreshCw } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { ErrorBanner } from '../components/ErrorBanner';
import { useAuth } from '../hooks/useAuth';
import type { ApiError } from '../types/auth';
import { parseApiError } from '../utils/error';

function getInitials(fullName: string): string {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'U';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function ProfilePage() {
  const { user, refreshUser, logout } = useAuth();
  const navigate = useNavigate();
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [apiError, setApiError] = useState<ApiError | null>(null);

  const handleRefresh = async () => {
    setApiError(null);
    setStatusMessage(null);
    setIsRefreshing(true);

    try {
      await refreshUser();
      setStatusMessage('Profile refreshed from the server.');
    } catch (error) {
      setApiError(parseApiError(error));
    } finally {
      setIsRefreshing(false);
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/login', { replace: true });
  };

  return (
    <div>
      <header className="page-header">
        <h2 className="page-title">Profile / Settings</h2>
        <p className="page-description">
          View your account information verified through the API session.
        </p>
      </header>

      <section className="card profile-card">
        {apiError && (
          <ErrorBanner
            variant="error"
            title={apiError.title}
            message={apiError.message}
            fieldErrors={apiError.fieldErrors}
          />
        )}

        {statusMessage && !apiError && (
          <ErrorBanner variant="success" message={statusMessage} />
        )}

        <div className="profile-hero-row">
          <span className="profile-avatar-lg" aria-hidden="true">
            {getInitials(user?.fullName ?? user?.email ?? 'User')}
          </span>
          <div>
            <h3 className="profile-identity-name">
              {user?.fullName ?? 'Authenticated User'}
            </h3>
            <p className="profile-identity-email">{user?.email ?? '—'}</p>
          </div>
        </div>

        <div className="profile-grid">
          <div className="profile-field-tile">
            <div className="profile-field-label">Full name</div>
            <div className="profile-field-value">{user?.fullName ?? '—'}</div>
          </div>

          <div className="profile-field-tile">
            <div className="profile-field-label">Email address</div>
            <div className="profile-field-value">{user?.email ?? '—'}</div>
          </div>

          <div className="profile-field-tile">
            <div className="profile-field-label">Account ID</div>
            <div className="profile-field-value">
              {user ? `#${user.id}` : '—'}
            </div>
          </div>
        </div>

        <div className="profile-actions">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={handleRefresh}
            disabled={isRefreshing}
          >
            {isRefreshing ? (
              <>
                <span className="spinner" aria-hidden="true" />
                <span>Refreshing...</span>
              </>
            ) : (
              <>
                <RefreshCw size={16} aria-hidden="true" />
                <span>Refresh profile</span>
              </>
            )}
          </button>

          <button
            type="button"
            className="btn btn-danger-outline"
            onClick={handleLogout}
          >
            <LogOut size={16} aria-hidden="true" />
            <span>Sign out</span>
          </button>
        </div>
      </section>
    </div>
  );
}
