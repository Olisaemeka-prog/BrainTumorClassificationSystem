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

export interface SelectedScanFile {
  file: File;
  previewUrl: string;
  name: string;
  size: number;
  type: string;
}
