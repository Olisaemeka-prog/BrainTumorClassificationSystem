import { apiClient } from './api';
import type {
  PredictionHistoryItem,
  PredictionResult,
} from '../types/prediction';

export const ALLOWED_MRI_EXTENSIONS = ['.jpg', '.jpeg', '.png'] as const;
export const ALLOWED_MRI_MIME_TYPES = ['image/jpeg', 'image/png'] as const;
export const MAX_MRI_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB

export function validateMriFile(file: File): string | null {
  if (file.size <= 0) {
    return 'The selected file is empty. Please choose a valid MRI image.';
  }

  if (file.size > MAX_MRI_FILE_SIZE_BYTES) {
    return 'File size exceeds the 10 MB limit. Please upload a smaller image.';
  }

  const lowerName = file.name.toLowerCase();
  const hasAllowedExtension = ALLOWED_MRI_EXTENSIONS.some((ext) =>
    lowerName.endsWith(ext),
  );
  if (!hasAllowedExtension) {
    return 'Unsupported file format. Please upload a JPEG (.jpg, .jpeg) or PNG (.png) image.';
  }

  const hasAllowedMimeType = ALLOWED_MRI_MIME_TYPES.some(
    (mime) => mime === file.type.toLowerCase(),
  );
  if (file.type && !hasAllowedMimeType) {
    return 'Unsupported image content type. Only JPEG and PNG images are allowed.';
  }

  return null;
}

export async function predictMriScan(file: File): Promise<PredictionResult> {
  const formData = new FormData();
  formData.append('Image', file);

  const { data } = await apiClient.post<PredictionResult>(
    '/api/Diagnostic/predict',
    formData,
  );

  return data;
}

export async function getPredictionHistory(
  signal?: AbortSignal,
): Promise<PredictionHistoryItem[]> {
  const { data } = await apiClient.get<PredictionHistoryItem[]>(
    '/api/Diagnostic/history',
    { signal },
  );

  return data;
}

export async function fetchPredictionImageBlob(
  imagePath: string,
  signal?: AbortSignal,
): Promise<Blob> {
  const { data } = await apiClient.get<Blob>(imagePath, {
    responseType: 'blob',
    signal,
  });

  return data;
}
