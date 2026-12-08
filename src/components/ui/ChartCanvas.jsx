// Thin React wrapper around Chart.js: recreates the chart when config changes, destroys on unmount.
import { useEffect, useRef } from 'react';
import Chart from 'chart.js/auto';

export default function ChartCanvas({ config, id, className = '' }) {
  const ref = useRef(null);
  useEffect(() => {
    if (!ref.current) return undefined;
    const chart = new Chart(ref.current, config);
    return () => chart.destroy();
  }, [config]);
  return <canvas id={id} ref={ref} className={className} />;
}

export const GRID = { grid: { color: 'rgba(255,255,255,0.05)' }, ticks: { color: '#94a3b8' } };
