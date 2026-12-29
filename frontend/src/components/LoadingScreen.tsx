interface LoadingScreenProps {
  message?: string;
}

export function LoadingScreen({
  message = 'Checking session...',
}: LoadingScreenProps) {
  return (
    <div className="loading-screen" role="status" aria-live="polite">
      <div className="spinner spinner-lg" aria-hidden="true" />
      <span>{message}</span>
    </div>
  );
}
