import { ArrowRight, History, UploadCloud, UserCog } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';

export function DashboardPage() {
  const { user } = useAuth();
  const displayName = user?.fullName || user?.email || 'User';

  return (
    <div>
      <header className="page-header">
        <h2 className="page-title">Welcome back, {displayName}</h2>
        <p className="page-description">
          Your authenticated workspace for the Brain Tumor Classification System.
        </p>
      </header>

      <div className="card-grid">
        <Link to="/diagnosis" className="card action-card">
          <span className="action-card-icon" aria-hidden="true">
            <UploadCloud size={20} />
          </span>
          <h3 className="action-card-title">Diagnosis / Upload</h3>
          <p className="action-card-text">
            Upload a brain MRI scan (JPEG or PNG) to run classification across
            Glioma, Meningioma, No Tumor, and Pituitary.
          </p>
          <span className="action-card-link">
            Start analysis <ArrowRight size={16} aria-hidden="true" />
          </span>
        </Link>

        <Link to="/history" className="card action-card">
          <span className="action-card-icon" aria-hidden="true">
            <History size={20} />
          </span>
          <h3 className="action-card-title">Prediction History</h3>
          <p className="action-card-text">
            Review past MRI predictions, confidence scores, timestamps, and
            securely retrieved scan images.
          </p>
          <span className="action-card-link">
            View history <ArrowRight size={16} aria-hidden="true" />
          </span>
        </Link>

        <Link to="/profile" className="card action-card">
          <span className="action-card-icon" aria-hidden="true">
            <UserCog size={20} />
          </span>
          <h3 className="action-card-title">Profile / Settings</h3>
          <p className="action-card-text">
            Inspect your authenticated account details and manage your current
            session.
          </p>
          <span className="action-card-link">
            View profile <ArrowRight size={16} aria-hidden="true" />
          </span>
        </Link>
      </div>

      <div className="info-banner">
        The MRI upload and brain tumour classification workspace is ready under{' '}
        <Link to="/diagnosis">Diagnosis / Upload</Link>. Prediction history
        retrieval is planned for a future stage.
      </div>
    </div>
  );
}
