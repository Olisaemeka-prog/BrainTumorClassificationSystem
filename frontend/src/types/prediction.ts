export interface ClassProbability {
  label: string;
  probability: number;
}

export interface PredictionResult {
  prediction: string;
  confidence: number;
  probabilities?: ClassProbability[];
  imagePath: string;
  predictionDate: string;
}

export const PREDICTION_CLASSES = [
  'Glioma',
  'Meningioma',
  'No Tumor',
  'Pituitary',
] as const;

export type PredictionClass = (typeof PREDICTION_CLASSES)[number];

export interface PredictionHistoryItem {
  id: number;
  predictedClass: string;
  confidence: number;
  imagePath: string;
  predictionDate: string;
}

export interface SelectedScanFile {
  file: File;
  previewUrl: string;
  name: string;
  size: number;
  type: string;
}
