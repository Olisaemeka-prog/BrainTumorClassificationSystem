export type MedicalClassVariant =
  | 'no-tumor'
  | 'glioma'
  | 'meningioma'
  | 'pituitary'
  | 'default';

export function formatDateTime(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) {
    return isoString;
  }
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date);
}

export function isNoTumorClass(predictedClass: string): boolean {
  return predictedClass.trim().toLowerCase() === 'no tumor';
}

export function getClassVariant(predictedClass: string): MedicalClassVariant {
  switch (predictedClass.trim().toLowerCase()) {
    case 'no tumor':
      return 'no-tumor';
    case 'glioma':
      return 'glioma';
    case 'meningioma':
      return 'meningioma';
    case 'pituitary':
      return 'pituitary';
    default:
      return 'default';
  }
}
