import React, { useId, useMemo } from 'react';
import { bayer4 } from '../../lib/dither';
import { landCoverage, type LatLon } from './worldLand';

export type { LatLon } from './worldLand';

export interface DotMapMarker {
  /** `[lat, lon]` in degrees */
  at: LatLon;
  /** Optional short label rendered beside the marker */
  label?: string;
  /** CSS color for marker and Bayer halo */
  color?: string;
}

export interface DotMapArc {
  from: LatLon;
  to: LatLon;
  color?: string;
}

export interface DotMapBounds {
  north: number;
  south: number;
  west: number;
  east: number;
}

export interface DotMapProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'children'> {
  markers?: readonly DotMapMarker[];
  arcs?: readonly DotMapArc[];
  /** CSS color for land dots. Default `var(--dither-grey)`. */
  color?: string;
  /** CSS color for markers, halos, and arcs. Default `var(--dither-ink)`. */
  accent?: string;
  /** Dots across full width. Default `140`. */
  columns?: number;
  shape?: 'square' | 'round';
  /** Halo radius in degrees cast around each marker via Bayer 4×4 dithering. Default `15`. */
  halo?: number;
  bounds?: DotMapBounds;
  animate?: boolean;
  title?: string;
}

const WORLD: DotMapBounds = { east: 180, north: 78, south: -56, west: -180 };
const NO_MARKERS: readonly DotMapMarker[] = [];
const NO_ARCS: readonly DotMapArc[] = [];

interface Grid {
  columns: number;
  rows: number;
  step: number;
  bounds: DotMapBounds;
}

const makeGrid = (columns: number, bounds: DotMapBounds): Grid => {
  const step = (bounds.east - bounds.west) / columns;
  return {
    bounds,
    columns,
    rows: Math.max(1, Math.round((bounds.north - bounds.south) / step)),
    step,
  };
};

const project = (grid: Grid, [lat, lon]: LatLon): readonly [number, number] => [
  (lon - grid.bounds.west) / grid.step,
  (grid.bounds.north - lat) / grid.step,
];

const runsPath = (grid: Grid, inked: (x: number, y: number) => boolean) => {
  let path = '';
  for (let y = 0; y < grid.rows; y += 1) {
    let start = -1;
    for (let x = 0; x <= grid.columns; x += 1) {
      const on = x < grid.columns && inked(x, y);
      if (on && start < 0) {
        start = x;
      } else if (!on && start >= 0) {
        path += `M${start} ${y}h${x - start}v1h${start - x}z`;
        start = -1;
      }
    }
  }
  return path;
};

const landCache = new Map<string, Uint8Array>();

const landCells = (grid: Grid) => {
  const { bounds, columns, rows, step } = grid;
  const key = `${columns}:${bounds.north}:${bounds.south}:${bounds.west}:${bounds.east}`;
  const cached = landCache.get(key);
  if (cached) return cached;

  const cells = new Uint8Array(columns * rows);
  for (let y = 0; y < rows; y += 1) {
    for (let x = 0; x < columns; x += 1) {
      const lat = bounds.north - (y + 0.5) * step;
      const lon = bounds.west + (x + 0.5) * step;
      cells[y * columns + x] = landCoverage(lat, lon) >= 0.5 ? 1 : 0;
    }
  }
  landCache.set(key, cells);
  return cells;
};

const haloOwner = (
  centres: readonly (readonly [number, number])[],
  radius: number,
  x: number,
  y: number
) => {
  let owner = -1;
  let best = 0;
  for (let index = 0; index < centres.length; index += 1) {
    const [cx, cy] = centres[index];
    const tone = 1 - Math.hypot(x + 0.5 - cx, y + 0.5 - cy) / radius;
    if (tone > best) {
      best = tone;
      owner = index;
    }
  }
  return owner >= 0 && Math.sqrt(best) > bayer4(x, y) ? owner : -1;
};

const arcPath = (grid: Grid, arc: DotMapArc) => {
  const [x1, y1] = project(grid, arc.from);
  const [x2, y2] = project(grid, arc.to);
  const lift = Math.hypot(x2 - x1, y2 - y1) * 0.32;
  const mx = (x1 + x2) / 2;
  const my = (y1 + y2) / 2 - lift;
  return `M${x1} ${y1}Q${mx} ${my} ${x2} ${y2}`;
};

const DotPattern: React.FC<{
  id: string;
  color: string;
  shape: 'square' | 'round';
}> = ({ id, color, shape }) => (
  <pattern id={id} width={1} height={1} patternUnits="userSpaceOnUse">
    {shape === 'round' ? (
      <circle cx={0.5} cy={0.5} r={0.32} fill={color} />
    ) : (
      <rect x={0.2} y={0.2} width={0.6} height={0.6} fill={color} />
    )}
  </pattern>
);

/**
 * Authentic 1:1 port of dithercn.dev/docs/backgrounds/dot-map:
 * Dithered dot-matrix world map built from Natural Earth RLE land data,
 * Bayer 4×4 marker halos, pulsing square markers, and lifted dotted arcs.
 */
export const DotMap: React.FC<DotMapProps> = ({
  markers = NO_MARKERS,
  arcs = NO_ARCS,
  color = 'var(--dither-grey)',
  accent = 'var(--dither-ink)',
  columns = 140,
  shape = 'square',
  halo = 15,
  bounds = WORLD,
  animate = true,
  title = 'Visitor world map',
  className = '',
  ...props
}) => {
  const id = useId().replace(/:/g, '');
  const grid = useMemo(
    () => makeGrid(Math.max(24, Math.round(columns)), bounds),
    [columns, bounds]
  );

  const layers = useMemo(() => {
    const cells = landCells(grid);
    const centres = markers.map((marker) => project(grid, marker.at));
    const radius = halo / grid.step;
    const owners = new Int16Array(cells.length).fill(-1);

    if (radius > 0 && centres.length > 0) {
      for (let y = 0; y < grid.rows; y += 1) {
        for (let x = 0; x < grid.columns; x += 1) {
          if (cells[y * grid.columns + x] === 1) {
            owners[y * grid.columns + x] = haloOwner(centres, radius, x, y);
          }
        }
      }
    }

    const at = (x: number, y: number) => y * grid.columns + x;
    const colors = [...new Set(markers.map((marker) => marker.color ?? accent))];

    return {
      halos: colors.map((haloColor) => ({
        color: haloColor,
        path: runsPath(grid, (x, y) => {
          const owner = owners[at(x, y)] ?? -1;
          return owner >= 0 && (markers[owner]?.color ?? accent) === haloColor;
        }),
      })),
      land: runsPath(
        grid,
        (x, y) => cells[at(x, y)] === 1 && owners[at(x, y)] === -1
      ),
    };
  }, [accent, grid, halo, markers]);

  const labels = markers.flatMap((m) => (m.label ? [m.label] : []));
  const ariaLabel = labels.length > 0 ? `${title}: ${labels.join(', ')}` : title;

  return (
    <div
      role="img"
      aria-label={ariaLabel}
      className={`relative w-full ${className}`}
      {...props}
    >
      <svg
        viewBox={`0 0 ${grid.columns} ${grid.rows}`}
        className="block h-auto w-full overflow-visible"
        aria-hidden="true"
      >
        <defs>
          <DotPattern id={`${id}-land`} color={color} shape={shape} />
          {layers.halos.map((layer, index) => (
            <DotPattern
              key={layer.color}
              id={`${id}-halo-${index}`}
              color={layer.color}
              shape={shape}
            />
          ))}
        </defs>

        <path d={layers.land} fill={`url(#${id}-land)`} opacity={0.55} />

        {layers.halos.map((layer, index) => (
          <path
            key={layer.color}
            d={layer.path}
            fill={`url(#${id}-halo-${index})`}
          />
        ))}

        {arcs.map((arc, index) => {
          const d = arcPath(grid, arc);
          const stroke = arc.color ?? accent;
          return (
            <g key={index} fill="none" stroke={stroke} strokeLinecap="butt">
              <path
                d={d}
                strokeWidth={0.45}
                strokeDasharray="0.6 0.9"
                opacity={0.65}
              />
              {animate && (
                <path
                  d={d}
                  pathLength={100}
                  strokeWidth={0.65}
                  strokeDasharray="14 86"
                  className="dcn-dot-map-run"
                  style={{ animationDelay: `${index * -0.7}s` }}
                />
              )}
            </g>
          );
        })}

        {markers.map((marker, index) => {
          const [x, y] = project(grid, marker.at);
          const fill = marker.color ?? accent;
          return (
            <g key={index} fill={fill}>
              {animate && (
                <rect
                  x={x - 0.85}
                  y={y - 0.85}
                  width={1.7}
                  height={1.7}
                  fill="none"
                  stroke={fill}
                  strokeWidth={0.28}
                  className="dcn-dot-map-pulse"
                  style={{ animationDelay: `${(index * 0.53) % 2.8}s` }}
                />
              )}
              <rect x={x - 0.85} y={y - 0.85} width={1.7} height={1.7} />
            </g>
          );
        })}
      </svg>

      {labels.length > 0 && (
        <div aria-hidden="true" className="pointer-events-none absolute inset-0">
          {markers.map((marker, index) => {
            if (!marker.label) return null;
            const [x, y] = project(grid, marker.at);
            return (
              <span
                key={index}
                style={{
                  left: `${(x / grid.columns) * 100}%`,
                  top: `${(y / grid.rows) * 100}%`,
                }}
                className="absolute translate-x-2 -translate-y-1/2 rounded-sm bg-[var(--background)]/80 px-1.5 py-0.5 font-mono text-[9.5px] leading-none whitespace-nowrap text-[var(--foreground)] backdrop-blur-sm"
              >
                {marker.label}
              </span>
            );
          })}
        </div>
      )}
    </div>
  );
};
