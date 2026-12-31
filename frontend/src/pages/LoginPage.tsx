import { useState } from 'react';
import type { FormEvent } from 'react';
import { Brain, Eye, EyeOff } from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { BrainLoopVideo } from '../components/BrainLoopVideo';
import { ErrorBanner } from '../components/ErrorBanner';
import { useAuth } from '../hooks/useAuth';
import type { ApiError } from '../types/auth';
import { parseApiError } from '../utils/error';
import '../styles/auth.css';

interface LocationState {
  from?: { pathname?: string };
  registeredEmail?: string;
  successMessage?: string;
}

interface FormErrors {
  email?: string;
  password?: string;
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const state = (location.state as LocationState | null) ?? null;

  const [email, setEmail] = useState(state?.registeredEmail ?? '');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<FormErrors>({});
  const [apiError, setApiError] = useState<ApiError | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const validate = (): FormErrors => {
    const errors: FormErrors = {};
    const trimmedEmail = email.trim();

    if (!trimmedEmail) {
      errors.email = 'Email address is required.';
    } else if (!EMAIL_PATTERN.test(trimmedEmail)) {
      errors.email = 'Enter a valid email address.';
    }

    if (!password) {
      errors.password = 'Password is required.';
    }

    return errors;
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setApiError(null);

    const errors = validate();
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) {
      return;
    }

    setIsSubmitting(true);
    try {
      await login({ email: email.trim(), password });
      const redirectTo = state?.from?.pathname;
      navigate(
        redirectTo && redirectTo !== '/login' && redirectTo !== '/register'
          ? redirectTo
          : '/dashboard',
        { replace: true },
      );
    } catch (error) {
      setApiError(parseApiError(error));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <main className="auth-page">
      <section className="auth-hero" aria-label="Neural MRI Diagnostics">
        <div className="auth-hero-media">
          <BrainLoopVideo label="Rotating 3D brain neural MRI visualization" />
        </div>
        <div className="auth-hero-overlay" aria-hidden="true" />

        <div className="auth-hero-top">
          <div className="auth-hero-brand">
            <div className="auth-brand-icon" aria-hidden="true">
              <Brain size={22} />
            </div>
            <div>
              <div className="auth-brand-title">BrainScan AI</div>
              <div className="auth-brand-subtitle">
                Obsidian Radiology Console
              </div>
            </div>
          </div>
        </div>

        <div className="auth-hero-bottom">
          <span className="auth-hero-badge">Neural MRI Diagnostics</span>
          <h2 className="auth-hero-title heading-silver">
            Precision brain MRI review for research workflows
          </h2>
          <p className="auth-hero-text">
            Authenticated scan analysis and history management across four
            classification categories with transparent model probability scores.
          </p>
          <div className="auth-class-strip" aria-label="Supported model classes">
            <span className="auth-class-pill">
              <span className="auth-class-dot auth-class-dot-no-tumor" aria-hidden="true" />
              No Tumor
            </span>
            <span className="auth-class-pill">
              <span className="auth-class-dot auth-class-dot-glioma" aria-hidden="true" />
              Glioma
            </span>
            <span className="auth-class-pill">
              <span className="auth-class-dot auth-class-dot-meningioma" aria-hidden="true" />
              Meningioma
            </span>
            <span className="auth-class-pill">
              <span className="auth-class-dot auth-class-dot-pituitary" aria-hidden="true" />
              Pituitary
            </span>
          </div>
        </div>
      </section>

      <div className="auth-panel">
        <div className="auth-card">
          <header className="auth-header">
            <h1 className="auth-title heading-silver">Sign in</h1>
            <p className="auth-subtitle">
              Access your workspace to manage MRI scans and results.
            </p>
          </header>

        {state?.successMessage && !apiError && (
          <ErrorBanner variant="success" message={state.successMessage} />
        )}

        {apiError && (
          <ErrorBanner
            variant="error"
            title={apiError.title}
            message={apiError.message}
            fieldErrors={apiError.fieldErrors}
          />
        )}

        <form className="auth-form" onSubmit={handleSubmit} noValidate>
          <div className="form-group">
            <label htmlFor="login-email" className="form-label">
              Email address
            </label>
            <input
              id="login-email"
              type="email"
              autoComplete="email"
              className={`form-input ${fieldErrors.email ? 'form-input-error' : ''}`}
              placeholder="name@example.com"
              value={email}
              onChange={(event) => {
                setEmail(event.target.value);
                if (fieldErrors.email) {
                  setFieldErrors((prev) => ({ ...prev, email: undefined }));
                }
              }}
              aria-invalid={Boolean(fieldErrors.email)}
              disabled={isSubmitting}
            />
            {fieldErrors.email && (
              <span className="field-error">{fieldErrors.email}</span>
            )}
          </div>

          <div className="form-group">
            <label htmlFor="login-password" className="form-label">
              Password
            </label>
            <div className="password-field">
              <input
                id="login-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                className={`form-input ${fieldErrors.password ? 'form-input-error' : ''}`}
                placeholder="Enter your password"
                value={password}
                onChange={(event) => {
                  setPassword(event.target.value);
                  if (fieldErrors.password) {
                    setFieldErrors((prev) => ({
                      ...prev,
                      password: undefined,
                    }));
                  }
                }}
                aria-invalid={Boolean(fieldErrors.password)}
                disabled={isSubmitting}
              />
              <button
                type="button"
                className="password-toggle"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
            {fieldErrors.password && (
              <span className="field-error">{fieldErrors.password}</span>
            )}
          </div>

          <button
            type="submit"
            className="btn btn-primary btn-full"
            disabled={isSubmitting}
          >
            {isSubmitting ? (
              <>
                <span className="spinner" aria-hidden="true" />
                <span>Signing in...</span>
              </>
            ) : (
              'Sign in'
            )}
          </button>
        </form>

          <footer className="auth-footer">
            Don&apos;t have an account? <Link to="/register">Create one</Link>
          </footer>
        </div>

        <p className="auth-disclaimer">
          For educational and research use only. Not a certified medical device.
        </p>
      </div>
    </main>
  );
}
