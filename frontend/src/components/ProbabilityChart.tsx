import type { ClassProbability } from '../types/prediction';
import { getClassVariant } from '../utils/format';

interface ProbabilityChartProps {
  probabilities: ClassProbability[];
  predictedClass: string;
}

export function ProbabilityChart({
  probabilities,
  predictedClass,
}: ProbabilityChartProps) {
  return (
    <div
      className="probability-chart"
      role="list"
      aria-label="Class probability breakdown"
    >
      {probabilities.map((item) => {
        const isPredicted =
          item.label.toLowerCase() === predictedClass.toLowerCase();
        const variant = getClassVariant(item.label);
        const clampedWidth = Math.max(0, Math.min(100, item.probability));

        return (
          <div
            key={item.label}
            className={`probability-row ${isPredicted ? 'probability-row-active' : ''}`}
            role="listitem"
          >
            <div className="probability-row-header">
              <span className="probability-label">
                <span
                  className={`probability-class-dot probability-dot-${variant}`}
                  aria-hidden="true"
                />
                {item.label}
                {isPredicted && (
                  <span className="probability-badge">Predicted</span>
                )}
              </span>
              <span className="probability-value">
                {item.probability.toFixed(2)}%
              </span>
            </div>
            <div
              className="probability-track"
              role="progressbar"
              aria-label={`${item.label} probability`}
              aria-valuenow={clampedWidth}
              aria-valuemin={0}
              aria-valuemax={100}
            >
              <div
                className={`probability-fill probability-fill-${variant}`}
                style={{ width: `${clampedWidth}%` }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}
