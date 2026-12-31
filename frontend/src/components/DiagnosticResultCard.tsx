import { AlertTriangle, Calendar, FileImage, RefreshCw } from 'lucide-react';
import type { PredictionResult, SelectedScanFile } from '../types/prediction';
import { formatDateTime, getClassVariant, isNoTumorClass } from '../utils/format';
import { ProbabilityChart } from './ProbabilityChart';

interface DiagnosticResultCardProps {
  result: PredictionResult;
  scanFile: SelectedScanFile;
  onReset: () => void;
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

const DISCLAIMER_TEXT =
  'Research and educational use only. This system is an experimental AI classification tool and is not a substitute for professional medical evaluation or clinical diagnosis.';

export function DiagnosticResultCard({
  result,
  scanFile,
  onReset,
}: DiagnosticResultCardProps) {
  const isNoTumor = isNoTumorClass(result.prediction);
  const classVariant = getClassVariant(result.prediction);
  const hasProbabilities =
    Array.isArray(result.probabilities) && result.probabilities.length > 0;

  return (
    <section className="card result-card" aria-label="Diagnostic analysis results">
      <div className="result-header">
        <div>
          <div className="result-eyebrow">Classification result</div>
          <h3 className="result-class heading-silver">{result.prediction}</h3>
        </div>
        <span className={`class-badge class-badge-${classVariant}`}>
          {isNoTumor ? 'No tumour detected' : 'Potential tumour class'}
        </span>
      </div>

      <div className="result-grid">
        <div className="result-image-panel">
          <div className="result-image-frame">
            <img
              src={scanFile.previewUrl}
              alt={`Uploaded MRI scan: ${scanFile.name}`}
              className="result-image"
            />
          </div>
          <dl className="scan-meta-list">
            <div className="scan-meta-item">
              <dt>
                <FileImage size={14} aria-hidden="true" />
                <span>Original filename</span>
              </dt>
              <dd>{scanFile.name}</dd>
            </div>
            <div className="scan-meta-item">
              <dt>
                <span>File size</span>
              </dt>
              <dd>{formatFileSize(scanFile.size)}</dd>
            </div>
            <div className="scan-meta-item">
              <dt>
                <Calendar size={14} aria-hidden="true" />
                <span>Analyzed at</span>
              </dt>
              <dd>{formatDateTime(result.predictionDate)}</dd>
            </div>
          </dl>
        </div>

        <div className="result-details-panel">
          <div className={`confidence-box confidence-box-${classVariant}`}>
            <span className="confidence-label">Model confidence score</span>
            <span className="confidence-value">
              {result.confidence.toFixed(2)}%
            </span>
            <p className="confidence-note">
              Indicates how strongly the model favours this class relative to
              the other classes. It is not a measure of clinical certainty.
            </p>
          </div>

          {hasProbabilities && (
            <div className="probabilities-section">
              <h4 className="probabilities-heading">
                Class probability breakdown
              </h4>
              <ProbabilityChart
                probabilities={result.probabilities ?? []}
                predictedClass={result.prediction}
              />
            </div>
          )}
        </div>
      </div>

      <div className="medical-disclaimer" role="note">
        <AlertTriangle
          size={18}
          className="medical-disclaimer-icon"
          aria-hidden="true"
        />
        <p>{DISCLAIMER_TEXT}</p>
      </div>

      <div className="result-actions">
        <button type="button" className="btn btn-primary" onClick={onReset}>
          <RefreshCw size={16} aria-hidden="true" />
          <span>Analyze another scan</span>
        </button>
      </div>
    </section>
  );
}
