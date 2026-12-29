import { AlertCircle, CheckCircle2 } from 'lucide-react';

interface ErrorBannerProps {
  variant?: 'error' | 'success';
  title?: string;
  message: string;
  fieldErrors?: Record<string, string[]>;
}

export function ErrorBanner({
  variant = 'error',
  title,
  message,
  fieldErrors,
}: ErrorBannerProps) {
  const details = fieldErrors
    ? Object.values(fieldErrors).flat().filter(Boolean)
    : [];

  const isSuccess = variant === 'success';
  const Icon = isSuccess ? CheckCircle2 : AlertCircle;

  return (
    <div
      className={`alert ${isSuccess ? 'alert-success' : 'alert-error'}`}
      role={isSuccess ? 'status' : 'alert'}
    >
      <Icon size={18} className="alert-icon" aria-hidden="true" />
      <div className="alert-content">
        {title && <div className="alert-title">{title}</div>}
        <div>{message}</div>
        {details.length > 0 && (
          <ul className="alert-list">
            {details.map((item, index) => (
              <li key={`${item}-${index}`}>{item}</li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
