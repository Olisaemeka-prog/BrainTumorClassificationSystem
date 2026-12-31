import { useState } from 'react';
import type { FormEvent } from 'react';
import { Brain, Eye, EyeOff } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { BrainLoopVideo } from '../components/BrainLoopVideo';
import { ErrorBanner } from '../components/ErrorBanner';
import { useAuth } from '../hooks/useAuth';
import type { ApiError } from '../types/auth';
import { parseApiError } from '../utils/error';
import '../styles/auth.css';

interface FormErrors {
  fullName?: string;
  email?: string;
  password?: string;
  confirmPassword?: string;
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<FormErrors>({});
  const [apiError, setApiError] = useState<ApiError | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const validate = (): FormErrors => {
    const errors: FormErrors = {};
    const trimmedName = fullName.trim();
    const trimmedEmail = email.trim();

    if (!trimmedName) {
      errors.fullName = 'Full name is required.';
    } else if (trimmedName.length > 150) {
      errors.fullName = 'Full name cannot exceed 150 characters.';
    }

    if (!trimmedEmail) {
      errors.email = 'Email address is required.';
    } else if (!EMAIL_PATTERN.test(trimmedEmail)) {
      errors.email = 'Enter a valid email address.';
    }

    if (!password) {
      errors.password = 'Password is required.';
    }

    if (!confirmPassword) {
      errors.confirmPassword = 'Please confirm your password.';
    } else if (password !== confirmPassword) {
      errors.confirmPassword = 'Passwords do not match.';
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
      const normalizedEmail = email.trim();
      await register({
        fullName: fullName.trim(),
        email: normalizedEmail,
        password,
      });

      navigate('/login', {
        replace: true,
        state: {
          registeredEmail: normalizedEmail,
          successMessage: 'Account created successfully. You can now sign in.',
        },
      });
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
            Create an authenticated workspace to upload MRI scans, inspect class
            probabilities, and review historical predictions securely.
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
            <h1 className="auth-title heading-silver">Create account</h1>
            <p className="auth-subtitle">
              Register to access the brain MRI classification workspace.
            </p>
          </header>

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
            <label htmlFor="register-name" className="form-label">
              Full name
            </label>
            <input
              id="register-name"
              type="text"
              autoComplete="name"
              className={`form-input ${fieldErrors.fullName ? 'form-input-error' : ''}`}
              placeholder="Dr. Jane Doe"
              value={fullName}
              onChange={(event) => {
                setFullName(event.target.value);
                if (fieldErrors.fullName) {
                  setFieldErrors((prev) => ({ ...prev, fullName: undefined }));
                }
              }}
              aria-invalid={Boolean(fieldErrors.fullName)}
              disabled={isSubmitting}
            />
            {fieldErrors.fullName && (
              <span className="field-error">{fieldErrors.fullName}</span>
            )}
          </div>

          <div className="form-group">
            <label htmlFor="register-email" className="form-label">
              Email address
            </label>
            <input
              id="register-email"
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
            <label htmlFor="register-password" className="form-label">
              Password
            </label>
            <div className="password-field">
              <input
                id="register-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                className={`form-input ${fieldErrors.password ? 'form-input-error' : ''}`}
                placeholder="6+ chars, A-Z, a-z, 0-9, and symbol"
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

          <div className="form-group">
            <label htmlFor="register-confirm-password" className="form-label">
              Confirm password
            </label>
            <input
              id="register-confirm-password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="new-password"
              className={`form-input ${fieldErrors.confirmPassword ? 'form-input-error' : ''}`}
              placeholder="Re-enter your password"
              value={confirmPassword}
              onChange={(event) => {
                setConfirmPassword(event.target.value);
                if (fieldErrors.confirmPassword) {
                  setFieldErrors((prev) => ({
                    ...prev,
                    confirmPassword: undefined,
                  }));
                }
              }}
              aria-invalid={Boolean(fieldErrors.confirmPassword)}
              disabled={isSubmitting}
            />
            {fieldErrors.confirmPassword && (
              <span className="field-error">{fieldErrors.confirmPassword}</span>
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
                <span>Creating account...</span>
              </>
            ) : (
              'Create account'
            )}
          </button>
        </form>

          <footer className="auth-footer">
            Already have an account? <Link to="/login">Sign in</Link>
          </footer>
        </div>

        <p className="auth-disclaimer">
          For educational and research use only. Not a certified medical device.
        </p>
      </div>
    </main>
  );
}
