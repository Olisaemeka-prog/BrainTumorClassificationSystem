import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import axios from 'axios';
import {
  AlertTriangle,
  Calendar,
  History,
  RefreshCw,
  Search,
  UploadCloud,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { AuthenticatedScanThumbnail } from '../components/AuthenticatedScanThumbnail';
import { ErrorBanner } from '../components/ErrorBanner';
import { getPredictionHistory } from '../services/predictionService';
import type { ApiError } from '../types/auth';
import {
  PREDICTION_CLASSES,
  type PredictionHistoryItem,
} from '../types/prediction';
import { parseApiError } from '../utils/error';
import { formatDateTime, getClassVariant } from '../utils/format';
import '../styles/history.css';

const DISCLAIMER_TEXT =
  'Research and educational use only. Prediction confidence reflects how strongly the model favoured a class relative to the others and is not a measure of clinical certainty or medical diagnosis.';

export function HistoryPage() {
  const [items, setItems] = useState<PredictionHistoryItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [apiError, setApiError] = useState<ApiError | null>(null);
  const [selectedClass, setSelectedClass] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const abortControllerRef = useRef<AbortController | null>(null);

  const loadHistory = useCallback(async () => {
    abortControllerRef.current?.abort();
    const controller = new AbortController();
    abortControllerRef.current = controller;

    setIsLoading(true);
    setApiError(null);

    try {
      const data = await getPredictionHistory(controller.signal);
      if (!controller.signal.aborted) {
        setItems(data);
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
    void loadHistory();
    return () => {
      abortControllerRef.current?.abort();
    };
  }, [loadHistory]);

  const filteredItems = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    return items.filter((item) => {
      const matchesClass =
        selectedClass === 'All' ||
        item.predictedClass.toLowerCase() === selectedClass.toLowerCase();

      if (!matchesClass) {
        return false;
      }

      if (!query) {
        return true;
      }

      const formattedDate = formatDateTime(item.predictionDate).toLowerCase();
      const confidenceText = `${item.confidence.toFixed(2)}%`;
      const idText = `#${item.id}`;

      return (
        item.predictedClass.toLowerCase().includes(query) ||
        formattedDate.includes(query) ||
        item.predictionDate.toLowerCase().includes(query) ||
        confidenceText.includes(query) ||
        idText.includes(query) ||
        String(item.id).includes(query)
      );
    });
  }, [items, searchQuery, selectedClass]);

  const hasActiveFilters =
    selectedClass !== 'All' || searchQuery.trim().length > 0;

  const handleClearFilters = () => {
    setSelectedClass('All');
    setSearchQuery('');
  };

  return (
    <div>
      <div className="history-header-row">
        <header className="page-header">
          <h2 className="page-title">Prediction History</h2>
          <p className="page-description">
            Review previous brain MRI classification results and securely
            stored scans associated with your account.
          </p>
        </header>

        <button
          type="button"
          className="btn btn-secondary"
          onClick={() => void loadHistory()}
          disabled={isLoading}
        >
          <RefreshCw size={16} aria-hidden="true" />
          <span>Refresh</span>
        </button>
      </div>

      {isLoading ? (
        <section className="card history-state-panel" role="status" aria-live="polite">
          <span className="spinner spinner-lg" aria-hidden="true" />
          <p className="placeholder-text">Loading your prediction history...</p>
        </section>
      ) : apiError ? (
        <section className="card history-error-stack">
          <ErrorBanner
            variant="error"
            title={apiError.title}
            message={apiError.message}
            fieldErrors={apiError.fieldErrors}
          />
          <div>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => void loadHistory()}
            >
              <RefreshCw size={16} aria-hidden="true" />
              <span>Try again</span>
            </button>
          </div>
        </section>
      ) : items.length === 0 ? (
        <section className="card placeholder-panel">
          <div className="placeholder-icon" aria-hidden="true">
            <History size={26} />
          </div>
          <h3 className="placeholder-title">No predictions recorded yet</h3>
          <p className="placeholder-text">
            Upload a brain MRI scan in the Diagnosis workspace to run a
            classification. Your results and thumbnails will appear here.
          </p>
          <Link to="/diagnosis" className="btn btn-primary">
            <UploadCloud size={16} aria-hidden="true" />
            <span>Analyze an MRI scan</span>
          </Link>
        </section>
      ) : (
        <>
          <section className="card history-toolbar" aria-label="Filter prediction history">
            <div className="history-controls-row">
              <div className="history-search-wrapper">
                <label htmlFor="history-search-input" className="sr-only">
                  Search prediction history
                </label>
                <Search
                  size={16}
                  className="history-search-icon"
                  aria-hidden="true"
                />
                <input
                  id="history-search-input"
                  type="search"
                  className="form-input history-search-input"
                  placeholder="Search by class, date, confidence, or scan ID..."
                  value={searchQuery}
                  onChange={(event) => setSearchQuery(event.target.value)}
                />
              </div>

              <div
                className="history-filter-group"
                role="group"
                aria-label="Filter by predicted class"
              >
                {(['All', ...PREDICTION_CLASSES] as const).map((label) => {
                  const isActive = selectedClass === label;
                  const chipVariant =
                    label === 'All' ? null : getClassVariant(label);
                  const activeClass = isActive
                    ? chipVariant
                      ? `filter-chip-active filter-chip-active-${chipVariant}`
                      : 'filter-chip-active'
                    : '';

                  return (
                    <button
                      key={label}
                      type="button"
                      className={`filter-chip ${activeClass}`.trim()}
                      aria-pressed={isActive}
                      onClick={() => setSelectedClass(label)}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="history-results-meta">
              <span>
                Showing <strong>{filteredItems.length}</strong> of{' '}
                <strong>{items.length}</strong>{' '}
                {items.length === 1 ? 'scan' : 'scans'}
              </span>

              {hasActiveFilters && (
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={handleClearFilters}
                >
                  Clear filters
                </button>
              )}
            </div>
          </section>

          {filteredItems.length === 0 ? (
            <section className="card placeholder-panel">
              <div className="placeholder-icon" aria-hidden="true">
                <Search size={24} />
              </div>
              <h3 className="placeholder-title">No matching scans found</h3>
              <p className="placeholder-text">
                No prediction records match your current search or class filter.
              </p>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={handleClearFilters}
              >
                Clear filters
              </button>
            </section>
          ) : (
            <div className="history-grid">
              {filteredItems.map((item) => {
                const variant = getClassVariant(item.predictedClass);
                const clampedConfidence = Math.max(
                  0,
                  Math.min(100, item.confidence),
                );

                return (
                  <article key={item.id} className="card history-card">
                    <div className="history-card-thumb">
                      <AuthenticatedScanThumbnail
                        imagePath={item.imagePath}
                        alt={`MRI scan #${item.id} classified as ${item.predictedClass}`}
                      />
                    </div>

                    <div className="history-card-body">
                      <div className="history-card-top">
                        <span className={`class-badge class-badge-${variant}`}>
                          {item.predictedClass}
                        </span>
                        <span className="history-card-id">Scan #{item.id}</span>
                      </div>

                      <div className="history-confidence-row">
                        <div className="history-confidence-header">
                          <span className="history-confidence-label">
                            Model confidence
                          </span>
                          <span className="history-confidence-value">
                            {item.confidence.toFixed(2)}%
                          </span>
                        </div>
                        <div
                          className="history-confidence-track"
                          role="progressbar"
                          aria-label={`Model confidence ${item.confidence.toFixed(2)}%`}
                          aria-valuenow={clampedConfidence}
                          aria-valuemin={0}
                          aria-valuemax={100}
                        >
                          <div
                            className={`history-confidence-fill history-confidence-fill-${variant}`}
                            style={{ width: `${clampedConfidence}%` }}
                          />
                        </div>
                      </div>

                      <div className="history-card-date">
                        <Calendar size={14} aria-hidden="true" />
                        <span>{formatDateTime(item.predictionDate)}</span>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}

          <div className="history-disclaimer" role="note">
            <AlertTriangle
              size={18}
              className="history-disclaimer-icon"
              aria-hidden="true"
            />
            <p>{DISCLAIMER_TEXT}</p>
          </div>
        </>
      )}
    </div>
  );
}
