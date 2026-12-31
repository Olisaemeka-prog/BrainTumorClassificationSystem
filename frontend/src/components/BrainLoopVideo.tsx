import { useEffect, useState } from 'react';
import { Brain } from 'lucide-react';

interface BrainLoopVideoProps {
  className?: string;
  fit?: 'cover' | 'contain';
  label?: string;
}

const BRAIN_LOOP_SRC = '/assets/brain-loop.mp4';

export function BrainLoopVideo({
  className = '',
  fit = 'cover',
  label = '3D brain visualization',
}: BrainLoopVideoProps) {
  const [hasError, setHasError] = useState(false);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) {
      return;
    }

    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    setPrefersReducedMotion(mediaQuery.matches);

    const handleChange = (event: MediaQueryListEvent) => {
      setPrefersReducedMotion(event.matches);
    };

    if (typeof mediaQuery.addEventListener === 'function') {
      mediaQuery.addEventListener('change', handleChange);
      return () => mediaQuery.removeEventListener('change', handleChange);
    }

    mediaQuery.addListener(handleChange);
    return () => mediaQuery.removeListener(handleChange);
  }, []);

  const showFallback = hasError || prefersReducedMotion;

  return (
    <div
      className={`brain-loop-shell ${fit === 'contain' ? 'brain-loop-contain' : ''} ${className}`.trim()}
      role="img"
      aria-label={label}
    >
      {showFallback ? (
        <div className="brain-loop-fallback" aria-hidden="true">
          <span className="brain-loop-ring brain-loop-ring-outer" />
          <span className="brain-loop-ring brain-loop-ring-inner" />
          <span className="brain-loop-emblem">
            <Brain size={38} />
          </span>
        </div>
      ) : (
        <video
          className="brain-loop-video"
          src={BRAIN_LOOP_SRC}
          autoPlay
          loop
          muted
          playsInline
          aria-hidden="true"
          onError={() => setHasError(true)}
        />
      )}
    </div>
  );
}
