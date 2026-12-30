import { useEffect, useState } from 'react';
import axios from 'axios';
import { ImageOff } from 'lucide-react';
import { fetchPredictionImageBlob } from '../services/predictionService';

interface AuthenticatedScanThumbnailProps {
  imagePath: string;
  alt: string;
  className?: string;
}

export function AuthenticatedScanThumbnail({
  imagePath,
  alt,
  className = '',
}: AuthenticatedScanThumbnailProps) {
  const [objectUrl, setObjectUrl] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    let createdUrl: string | null = null;

    setIsLoading(true);
    setHasError(false);
    setObjectUrl(null);

    if (!imagePath) {
      setIsLoading(false);
      setHasError(true);
      return () => {
        controller.abort();
      };
    }

    fetchPredictionImageBlob(imagePath, controller.signal)
      .then((blob) => {
        if (!active) {
          return;
        }
        createdUrl = URL.createObjectURL(blob);
        setObjectUrl(createdUrl);
        setIsLoading(false);
      })
      .catch((error: unknown) => {
        if (axios.isCancel(error) || controller.signal.aborted || !active) {
          return;
        }
        setHasError(true);
        setIsLoading(false);
      });

    return () => {
      active = false;
      controller.abort();
      if (createdUrl) {
        URL.revokeObjectURL(createdUrl);
      }
    };
  }, [imagePath]);

  if (isLoading) {
    return (
      <div
        className={`scan-thumb-placeholder ${className}`.trim()}
        aria-label="Loading scan thumbnail"
      >
        <span className="spinner" aria-hidden="true" />
      </div>
    );
  }

  if (hasError || !objectUrl) {
    return (
      <div
        className={`scan-thumb-placeholder scan-thumb-error ${className}`.trim()}
        role="img"
        aria-label="Scan image unavailable"
      >
        <ImageOff size={20} aria-hidden="true" />
        <span>Image unavailable</span>
      </div>
    );
  }

  return (
    <img
      src={objectUrl}
      alt={alt}
      className={`scan-thumb-image ${className}`.trim()}
    />
  );
}
