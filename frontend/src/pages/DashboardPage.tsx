import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import axios from 'axios';
import {
  AlertTriangle,
  ArrowRight,
  History,
  RefreshCw,
  UploadCloud,
  UserCog,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { AuthenticatedScanThumbnail } from '../components/AuthenticatedScanThumbnail';
import { ErrorBanner } from '../components/ErrorBanner';
import { useAuth } from '../hooks/useAuth';
import { getPredictionHistory } from '../services/predictionService';
import type { ApiError } from '../types/auth';
import {
  PREDICTION_CLASSES,
  type PredictionHistoryItem,
} from '../types/prediction';
import { parseApiError } from '../utils/error';
import { formatDateTime, getClassVariant } from '../utils/format';
import '../styles/history.css';

const RECENT_ACTIVITY_LIMIT = 5;

const DISCLAIMER_TEXT =
  'Research and educational use only. Prediction confidence scores indicate model preference relative to other classes and must not be treated as diagnostic certainty.';

export function DashboardPage() {
  const { user } = useAuth();
  const displayName = user?.fullName || user?.email || 'User';

  const [history, setHistory] = useState<PredictionHistoryItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [apiError, setApiError] = useState<ApiError | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  const loadSummary = useCallback(async () => {
    abortControllerRef.current?.abort();
    const controller = new AbortController();
    abortControllerRef.current = controller;

    setIsLoading(true);
    setApiError(null);

    try {
      const data = await getPredictionHistory(controller.signal);
      if (!controller.signal.aborted) {
        setHistory(data);
      }
    } catch (error) {
      if (axios.isCancel(error) || controller.signal.aborted) {
        return;
      }
      setApiError(parseApiError(error));
    } finally {
      if (!controller.signal.aborted) {
        setIsLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    void loadSummary();
    return () => {
      abortControllerRef.current?.abort();
    };
  }, [loadSummary]);

  const mostRecent = history[0] ?? null;
  const recentScans = history.slice(0, RECENT_ACTIVITY_LIMIT);

  const classBreakdown = useMemo(() => {
    const counts = new Map<string, number>();
    for (const label of PREDICTION_CLASSES) {
      counts.set(label, 0);
    }

    for (const item of history) {
      const matchedLabel = PREDICTION_CLASSES.find(
        (label) => label.toLowerCase() === item.predictedClass.toLowerCase(),
      );
      const key = matchedLabel ?? item.predictedClass;
      counts.set(key, (counts.get(key) ?? 0) + 1);
    }

    return Array.from(counts.entries()).map(([label, count]) => ({
      label,
      count,
      percentage: history.length > 0 ? (count / history.length) * 100 : 0,
    }));
  }, [history]);

  return (
    <div>
      <header className="page-header">
        <h2 className="page-title">Welcome back, {displayName}</h2>
        <p className="page-description">
          Your authenticated workspace for the Brain Tumor Classification System.
        </p>
      </header>

      <div className="card-grid dashboard-section-spacer">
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

      {isLoading ? (
        <section
          className="card history-state-panel dashboard-section-spacer"
          role="status"
          aria-live="polite"
        >
          <span className="spinner spinner-lg" aria-hidden="true" />
          <p className="placeholder-text">Loading scan summary...</p>
        </section>
      ) : apiError ? (
        <section className="card history-error-stack dashboard-section-spacer">
          <ErrorBanner
            variant="error"
            title={apiError.title}
            message={apiError.message}
            fieldErrors={apiError.fieldErrors}
          />
          <div>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => void loadSummary()}
            >
              <RefreshCw size={16} aria-hidden="true" />
              <span>Retry summary</span>
            </button>
          </div>
        </section>
      ) : (
        <>
          <section
            className="dashboard-stats-grid"
            aria-label="Prediction history summary"
          >
            <div className="card stat-card">
              <span className="stat-label">Total scans</span>
              <span className="stat-value">{history.length}</span>
              <span className="stat-subtext">Recorded in your account</span>
            </div>

            <div className="card stat-card">
              <span className="stat-label">Most recent prediction</span>
              <span className="stat-value">
                {mostRecent ? mostRecent.predictedClass : '—'}
              </span>
              <span className="stat-subtext">
                {mostRecent
                  ? `${mostRecent.confidence.toFixed(2)}% model confidence`
                  : 'No scans analyzed yet'}
              </span>
            </div>

            <div className="card stat-card">
              <span className="stat-label">Last scan activity</span>
              <span className="stat-value stat-value-date">
                {mostRecent ? formatDateTime(mostRecent.predictionDate) : '—'}
              </span>
              <span className="stat-subtext">
                {mostRecent ? `Scan #${mostRecent.id}` : 'Upload a scan to begin'}
              </span>
            </div>
          </section>

          <div className="dashboard-insights-grid">
            <section className="card">
              <div className="section-card-header">
                <h3 className="section-card-title">Recent scan activity</h3>
                <Link to="/history" className="section-card-link">
                  View all <ArrowRight size={14} aria-hidden="true" />
                </Link>
              </div>

              {recentScans.length === 0 ? (
                <p className="dashboard-empty-inline">
                  No scans recorded yet.{' '}
                  <Link to="/diagnosis">Upload your first brain MRI scan</Link>{' '}
                  to see activity here.
                </p>
              ) : (
                <div className="recent-activity-list">
                  {recentScans.map((item) => {
                    const variant = getClassVariant(item.predictedClass);
                    return (
                      <div key={item.id} className="recent-activity-item">
                        <div className="recent-activity-thumb">
                          <AuthenticatedScanThumbnail
                            imagePath={item.imagePath}
                            alt={`Scan #${item.id} thumbnail`}
                          />
                        </div>
                        <div className="recent-activity-content">
                          <div className="recent-activity-top">
                            <span className={`class-badge class-badge-${variant}`}>
                              {item.predictedClass}
                            </span>
                            <span className="recent-activity-confidence">
                              {item.confidence.toFixed(2)}%
                            </span>
                          </div>
                          <span className="recent-activity-date">
                            {formatDateTime(item.predictionDate)} &bull; Scan #
                            {item.id}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            <section className="card">
              <div className="section-card-header">
                <h3 className="section-card-title">Breakdown by class</h3>
              </div>

              <div className="breakdown-list">
                {classBreakdown.map((entry) => {
                  const variant = getClassVariant(entry.label);
                  return (
                    <div key={entry.label} className="breakdown-row">
                      <div className="breakdown-row-header">
                        <span className="breakdown-label">
                          <span
                            className={`breakdown-dot breakdown-dot-${variant}`}
                            aria-hidden="true"
                          />
                          {entry.label}
                        </span>
                        <span className="breakdown-count">
                          {entry.count} ({entry.percentage.toFixed(0)}%)
                        </span>
                      </div>
                      <div className="breakdown-track">
                        <div
                          className={`breakdown-fill breakdown-fill-${variant}`}
                          style={{ width: `${entry.percentage}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          </div>
        </>
      )}

      <div className="history-disclaimer" role="note">
        <AlertTriangle
          size={18}
          className="history-disclaimer-icon"
          aria-hidden="true"
        />
        <p>{DISCLAIMER_TEXT}</p>
      </div>
    </div>
  );
}
