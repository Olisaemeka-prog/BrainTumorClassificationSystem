import { useEffect, useRef, useState } from 'react';
import type { ChangeEvent, DragEvent, KeyboardEvent } from 'react';
import {
  FileImage,
  Replace,
  Sparkles,
  Trash2,
  UploadCloud,
} from 'lucide-react';
import { BrainLoopVideo } from '../components/BrainLoopVideo';
import { DiagnosticResultCard } from '../components/DiagnosticResultCard';
import { ErrorBanner } from '../components/ErrorBanner';
import {
  predictMriScan,
  validateMriFile,
} from '../services/predictionService';
import type { ApiError } from '../types/auth';
import type { PredictionResult, SelectedScanFile } from '../types/prediction';
import { parseApiError } from '../utils/error';
import '../styles/diagnosis.css';

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function DiagnosisPage() {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const previewUrlRef = useRef<string | null>(null);

  const [selectedScan, setSelectedScan] = useState<SelectedScanFile | null>(
    null,
  );
  const [result, setResult] = useState<PredictionResult | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [apiError, setApiError] = useState<ApiError | null>(null);

  useEffect(() => {
    return () => {
      if (previewUrlRef.current) {
        URL.revokeObjectURL(previewUrlRef.current);
      }
    };
  }, []);

  const clearPreviewUrl = () => {
    if (previewUrlRef.current) {
      URL.revokeObjectURL(previewUrlRef.current);
      previewUrlRef.current = null;
    }
  };

  const resetFileInput = () => {
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const applySelectedFile = (file: File) => {
    setApiError(null);
    setResult(null);

    const error = validateMriFile(file);
    if (error) {
      setValidationError(error);
      return;
    }

    clearPreviewUrl();
    const previewUrl = URL.createObjectURL(file);
    previewUrlRef.current = previewUrl;

    setValidationError(null);
    setSelectedScan({
      file,
      previewUrl,
      name: file.name,
      size: file.size,
      type: file.type || 'Unknown',
    });
  };

  const handleFileInputChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      applySelectedFile(file);
    }
    resetFileInput();
  };

  const handleOpenPicker = () => {
    if (isSubmitting) return;
    fileInputRef.current?.click();
  };

  const handleDropzoneKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      handleOpenPicker();
    }
  };

  const handleDragOver = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    if (!isSubmitting) {
      setIsDragging(true);
    }
  };

  const handleDragLeave = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragging(false);

    if (isSubmitting) return;

    const file = event.dataTransfer.files?.[0];
    if (file) {
      applySelectedFile(file);
    }
  };

  const handleRemoveFile = () => {
    if (isSubmitting) return;
    clearPreviewUrl();
    resetFileInput();
    setSelectedScan(null);
    setResult(null);
    setValidationError(null);
    setApiError(null);
  };

  const handleAnalyze = async () => {
    if (!selectedScan || isSubmitting) return;

    setValidationError(null);
    setApiError(null);
    setIsSubmitting(true);

    try {
      const prediction = await predictMriScan(selectedScan.file);
      setResult(prediction);
    } catch (error) {
      setApiError(parseApiError(error));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div>
      <header className="page-header">
        <h2 className="page-title">Diagnosis / Upload</h2>
        <p className="page-description">
          Upload a brain MRI image (JPEG or PNG, max 10 MB) for AI-assisted
          classification across Glioma, Meningioma, No Tumor, and Pituitary.
        </p>
      </header>

      <input
        ref={fileInputRef}
        id="mri-file-input"
        type="file"
        accept="image/jpeg,image/png,.jpg,.jpeg,.png"
        className="sr-only"
        onChange={handleFileInputChange}
        disabled={isSubmitting}
      />

      {result && selectedScan ? (
        <DiagnosticResultCard
          result={result}
          scanFile={selectedScan}
          onReset={handleRemoveFile}
        />
      ) : (
        <section className="card upload-card">
          {validationError && (
            <div className="upload-banner">
              <ErrorBanner
                variant="error"
                title="Invalid image"
                message={validationError}
              />
            </div>
          )}

          {apiError && (
            <div className="upload-banner">
              <ErrorBanner
                variant="error"
                title={apiError.title}
                message={apiError.message}
                fieldErrors={apiError.fieldErrors}
              />
            </div>
          )}

          {isSubmitting && selectedScan ? (
            <div
              className="inference-viewport"
              role="status"
              aria-live="polite"
            >
              <div className="inference-video-frame">
                <BrainLoopVideo
                  fit="cover"
                  label="3D brain visualization during MRI analysis"
                />
                <div className="inference-video-vignette" aria-hidden="true" />
              </div>

              <div className="inference-copy">
                <span className="inference-eyebrow">
                  <span className="spinner" aria-hidden="true" />
                  <span>Neural inference running</span>
                </span>
                <h3 className="inference-title heading-silver">
                  Analyzing MRI Scan...
                </h3>
                <p className="inference-description">
                  Processing your uploaded scan across Glioma, Meningioma, No
                  Tumor, and Pituitary classes. Please keep this console open
                  until classification finishes.
                </p>
                <div className="inference-meta">
                  <FileImage size={15} aria-hidden="true" />
                  <span>
                    {selectedScan.name} &bull;{' '}
                    {formatFileSize(selectedScan.size)}
                  </span>
                </div>
              </div>
            </div>
          ) : !selectedScan ? (
            <div
              className={`dropzone ${isDragging ? 'dropzone-active' : ''} ${validationError ? 'dropzone-error' : ''}`}
              role="button"
              tabIndex={0}
              aria-label="Upload brain MRI image. Press Enter or Space to open the file picker, or drag and drop a JPEG or PNG file."
              onClick={handleOpenPicker}
              onKeyDown={handleDropzoneKeyDown}
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
            >
              <div className="dropzone-icon" aria-hidden="true">
                <UploadCloud size={28} />
              </div>
              <h3 className="dropzone-title">
                Drag &amp; drop your MRI scan here
              </h3>
              <p className="dropzone-subtitle">
                or click to browse files from your device
              </p>
              <span className="dropzone-hint">
                Supported formats: JPEG, PNG &bull; Maximum size: 10 MB
              </span>
            </div>
          ) : (
            <div className="preview-layout">
              <div className="preview-image-frame">
                <img
                  src={selectedScan.previewUrl}
                  alt={`Preview of selected MRI scan: ${selectedScan.name}`}
                  className="preview-image"
                />
              </div>

              <div className="preview-details">
                <div className="preview-file-header">
                  <span className="preview-file-icon" aria-hidden="true">
                    <FileImage size={20} />
                  </span>
                  <div className="preview-file-meta">
                    <div className="preview-file-name">{selectedScan.name}</div>
                    <div className="preview-file-info">
                      {formatFileSize(selectedScan.size)} &bull;{' '}
                      {selectedScan.type}
                    </div>
                  </div>
                </div>

                <p className="preview-help-text">
                  Confirm the preview shows the intended MRI scan before
                  starting analysis. Processing may take a moment while the
                  model runs inference.
                </p>

                <div className="preview-actions">
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={handleAnalyze}
                    disabled={isSubmitting}
                  >
                    <Sparkles size={16} aria-hidden="true" />
                    <span>Analyze MRI scan</span>
                  </button>

                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={handleOpenPicker}
                    disabled={isSubmitting}
                  >
                    <Replace size={16} aria-hidden="true" />
                    <span>Replace image</span>
                  </button>

                  <button
                    type="button"
                    className="btn btn-danger-outline"
                    onClick={handleRemoveFile}
                    disabled={isSubmitting}
                  >
                    <Trash2 size={16} aria-hidden="true" />
                    <span>Remove</span>
                  </button>
                </div>
              </div>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
