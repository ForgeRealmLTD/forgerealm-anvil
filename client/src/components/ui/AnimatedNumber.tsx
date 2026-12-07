import { useEffect, useRef } from 'react';
import { animate, useReducedMotion } from 'framer-motion';

interface AnimatedNumberProps {
  value: number;
  format: (n: number) => string;
  className?: string;
}

// A figure that rolls to its new value instead of jumping. The text node is
// written directly so a running total never re-renders its parent.
export default function AnimatedNumber({ value, format, className }: AnimatedNumberProps) {
  const ref = useRef<HTMLSpanElement>(null);
  const shown = useRef(value);
  const initial = useRef(format(value));
  const formatRef = useRef(format);
  formatRef.current = format;
  const reduce = useReducedMotion();

  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    const from = shown.current;
    if (reduce || from === value || !Number.isFinite(from) || !Number.isFinite(value)) {
      shown.current = value;
      node.textContent = formatRef.current(value);
      return;
    }
    const controls = animate(from, value, {
      duration: 0.42,
      ease: [0.2, 0.9, 0.25, 1],
      onUpdate: (v) => {
        shown.current = v;
        node.textContent = formatRef.current(v);
      },
      onComplete: () => {
        shown.current = value;
        node.textContent = formatRef.current(value);
      },
    });
    return () => controls.stop();
  }, [value, reduce]);

  return (
    <span ref={ref} className={className}>
      {initial.current}
    </span>
  );
}
