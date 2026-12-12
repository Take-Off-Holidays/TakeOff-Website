import { useEffect, useLayoutEffect, useRef, useState } from 'react';

const cues = {
  entrance: 660,
  skip: 650,
  impact: 790,
  impression: 790,
  route: 1220,
  celebrate: 1290,
  reveal: 2040,
  revealDuration: 660,
};
export const revealEasing = 'cubic-bezier(.22, 1, .36, 1)';
export const timelineStyles = Object.fromEntries(
  Object.entries(cues).map(([name, time]) => [`--passport-${name}`, `${time}ms`]),
);

export default function useTimeline() {
  const [reveal, setReveal] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'playing');
  const [canSkip, setCanSkip] = useState(false);
  const recordRef = useRef(null);
  const previousBounds = useRef(null);

  useEffect(() => {
    if (reveal !== 'playing') return;
    const timers = [
      setTimeout(() => setCanSkip(true), cues.skip),
      setTimeout(() => navigator.vibrate?.(18), cues.impact),
      setTimeout(() => {
        previousBounds.current = recordRef.current?.getBoundingClientRect();
        setReveal('animated');
      }, cues.reveal),
    ];
    return () => timers.forEach(clearTimeout);
  }, [reveal]);

  useLayoutEffect(() => {
    if (reveal !== 'animated') return;
    const record = recordRef.current;
    const before = previousBounds.current;
    const after = record?.getBoundingClientRect();
    if (!before?.width || !after?.width || !after.height) return;

    // Preserve the previous position and size while the receipt enters its final layout.
    const animation = record.animate([
      { transformOrigin: 'top left', transform: `translate(${before.left - after.left}px, ${before.top - after.top}px) scale(${before.width / after.width})` },
      { transformOrigin: 'top left', transform: 'none' },
    ], { duration: cues.revealDuration, easing: revealEasing });
    return () => animation.cancel();
  }, [reveal]);

  return { finished: reveal !== 'playing', instant: reveal === 'instant', canSkip, recordRef, skip: () => setReveal('instant') };
}
