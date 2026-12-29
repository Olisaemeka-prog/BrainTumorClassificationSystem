import { UploadCloud } from 'lucide-react';

export function DiagnosisPage() {
  return (
    <div>
      <header className="page-header">
        <h2 className="page-title">Diagnosis / Upload</h2>
        <p className="page-description">
          Upload a brain MRI scan to run AI-assisted tumour classification.
        </p>
      </header>

      <section className="card placeholder-panel">
        <div className="placeholder-icon" aria-hidden="true">
          <UploadCloud size={26} />
        </div>
        <span className="status-pill">Scheduled for Stage 4</span>
        <h3 className="placeholder-title">MRI upload &amp; prediction module</h3>
        <p className="placeholder-text">
          This protected route is ready. File upload validation, progress
          tracking, and model prediction results will be integrated here in
          Stage 4 without modifying Stage 3 authentication.
        </p>
      </section>
    </div>
  );
}
