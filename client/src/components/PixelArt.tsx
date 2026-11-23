import { memo } from 'react';
import type { Run } from '../pixel/grid';

export const PixelRuns = memo(function PixelRuns({ runs }: { runs: Run[] }) {
  return (
    <>
      {runs.map((r, i) => (
        <rect key={i} x={r.x} y={r.y} width={r.w} height={1} fill={r.c} />
      ))}
    </>
  );
});
