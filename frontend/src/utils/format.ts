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
