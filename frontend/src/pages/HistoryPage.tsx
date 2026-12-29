import { History } from 'lucide-react';

export function HistoryPage() {
  return (
    <div>
      <header className="page-header">
        <h2 className="page-title">Prediction History</h2>
        <p className="page-description">
          View previous brain MRI classification results associated with your
          account.
        </p>
      </header>

      <section className="card placeholder-panel">
        <div className="placeholder-icon" aria-hidden="true">
          <History size={26} />
        </div>
        <span className="status-pill">Scheduled for Stage 4</span>
        <h3 className="placeholder-title">No history loaded yet</h3>
        <p className="placeholder-text">
          This protected route is ready. The authenticated history endpoint and
          secure image preview workflow will be connected here in Stage 4.
        </p>
      </section>
    </div>
  );
}
