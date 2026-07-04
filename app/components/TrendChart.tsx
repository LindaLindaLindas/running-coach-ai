"use client";

import { useId, useState } from "react";
import { formatPace } from "@/app/lib/coach";

export type TrendChartPoint = {
  label: string;
  value: number | null;
};

export type TrendChartUnit = "km" | "pace";

type TrendChartProps = {
  title: string;
  kind: "bar" | "line";
  points: TrendChartPoint[];
  unit: TrendChartUnit;
  emptyMessage: string;
};

// `unit` (a plain string) crosses the server/client boundary; a formatter
// function couldn't, since Server Components can't pass functions as props.
const FORMATTERS: Record<TrendChartUnit, (value: number) => string> = {
  km: (v) => `${v.toFixed(1)}km`,
  pace: formatPace,
};

const WIDTH = 640;
const HEIGHT = 220;
const PADDING = { top: 16, right: 16, bottom: 28, left: 44 };
const PLOT_WIDTH = WIDTH - PADDING.left - PADDING.right;
const PLOT_HEIGHT = HEIGHT - PADDING.top - PADDING.bottom;
const BAR_MAX_WIDTH = 24;
const BAR_RADIUS = 4;

/** Rounds a scale max up to a "clean" step (1/2/5/10 x 10^n) for gridlines. */
function niceStep(value: number): number {
  if (value <= 0) return 1;
  const exp = Math.floor(Math.log10(value));
  const base = Math.pow(10, exp);
  const norm = value / base;
  const niceNorm = norm <= 1 ? 1 : norm <= 2 ? 2 : norm <= 5 ? 5 : 10;
  return niceNorm * base;
}

function topRoundedRectPath(
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number
): string {
  if (height <= 0) return "";
  const r = Math.min(radius, width / 2, height);
  return `M${x},${y + height} L${x},${y + r} Q${x},${y} ${x + r},${y} L${x + width - r},${y} Q${x + width},${y} ${x + width},${y + r} L${x + width},${y + height} Z`;
}

export function TrendChart({
  title,
  kind,
  points,
  unit,
  emptyMessage,
}: TrendChartProps) {
  const formatValue = FORMATTERS[unit];
  const gradientId = useId().replace(/[^a-zA-Z0-9]/g, "");
  const [hoverIndex, setHoverIndex] = useState<number | null>(null);

  const values = points
    .map((p) => p.value)
    .filter((v): v is number => v !== null);
  const hasData = values.length > 0 && values.some((v) => v > 0);

  if (!hasData) {
    return (
      <div className="rounded-xl border border-zinc-200 p-4 dark:border-zinc-800">
        <h3 className="text-sm font-medium text-zinc-700 dark:text-zinc-300">
          {title}
        </h3>
        <p className="mt-8 mb-8 text-center text-sm text-zinc-400 dark:text-zinc-500">
          {emptyMessage}
        </p>
      </div>
    );
  }

  const maxValue = Math.max(...values);
  const step = niceStep(maxValue / 3);
  const yMax = Math.ceil(maxValue / step) * step || step;
  const gridLines: number[] = [];
  for (let v = 0; v <= yMax + step / 1000; v += step) {
    gridLines.push(Math.round(v * 100) / 100);
  }

  const n = points.length;
  const bandWidth = PLOT_WIDTH / n;
  const xCenter = (i: number) => PADDING.left + bandWidth * i + bandWidth / 2;
  const yFor = (value: number) =>
    PADDING.top + PLOT_HEIGHT - (value / yMax) * PLOT_HEIGHT;

  const linePath = points
    .reduce<string[]>((segments, p, i) => {
      if (p.value === null) return segments;
      const command = i === 0 || points[i - 1].value === null ? "M" : "L";
      segments.push(`${command}${xCenter(i)},${yFor(p.value)}`);
      return segments;
    }, [])
    .join(" ");

  const lastIndexWithValue = [...points]
    .map((p, i) => ({ p, i }))
    .reverse()
    .find(({ p }) => p.value !== null)?.i;

  return (
    <div className="rounded-xl border border-zinc-200 p-4 dark:border-zinc-800">
      <h3 className="text-sm font-medium text-zinc-700 dark:text-zinc-300">
        {title}
      </h3>
      <svg
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        className="mt-2 w-full"
        role="img"
        aria-label={title}
      >
        <style>{`
          .tc-${gradientId}-mark { fill: #2a78d6; stroke: #2a78d6; }
          .tc-${gradientId}-grid { stroke: #e4e4e7; }
          .tc-${gradientId}-axis-text { fill: #71717a; }
          .tc-${gradientId}-surface { fill: #ffffff; }
          @media (prefers-color-scheme: dark) {
            .tc-${gradientId}-mark { fill: #3987e5; stroke: #3987e5; }
            .tc-${gradientId}-grid { stroke: #27272a; }
            .tc-${gradientId}-axis-text { fill: #a1a1aa; }
            .tc-${gradientId}-surface { fill: #18181b; }
          }
        `}</style>

        {gridLines.map((v) => (
          <g key={v}>
            <line
              x1={PADDING.left}
              x2={WIDTH - PADDING.right}
              y1={yFor(v)}
              y2={yFor(v)}
              className={`tc-${gradientId}-grid`}
              strokeWidth={1}
            />
            <text
              x={PADDING.left - 8}
              y={yFor(v)}
              textAnchor="end"
              dominantBaseline="middle"
              fontSize={10}
              className={`tc-${gradientId}-axis-text`}
            >
              {v === 0 ? "0" : formatValue(v)}
            </text>
          </g>
        ))}

        {points.map((p, i) => (
          <text
            key={p.label}
            x={xCenter(i)}
            y={HEIGHT - 8}
            textAnchor="middle"
            fontSize={10}
            className={`tc-${gradientId}-axis-text`}
          >
            {p.label}
          </text>
        ))}

        {kind === "bar" &&
          points.map((p, i) => {
            if (p.value === null || p.value <= 0) return null;
            const barWidth = Math.min(BAR_MAX_WIDTH, bandWidth * 0.6);
            const x = xCenter(i) - barWidth / 2;
            const y = yFor(p.value);
            const height = PADDING.top + PLOT_HEIGHT - y;
            return (
              <path
                key={p.label}
                d={topRoundedRectPath(x, y, barWidth, height, BAR_RADIUS)}
                className={`tc-${gradientId}-mark`}
                style={{
                  filter:
                    hoverIndex === i ? "brightness(1.15)" : undefined,
                }}
              />
            );
          })}

        {kind === "line" && linePath && (
          <path
            d={linePath}
            fill="none"
            className={`tc-${gradientId}-mark`}
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}

        {kind === "line" &&
          lastIndexWithValue !== undefined &&
          (() => {
            const p = points[lastIndexWithValue];
            if (p.value === null) return null;
            return (
              <g>
                <circle
                  cx={xCenter(lastIndexWithValue)}
                  cy={yFor(p.value)}
                  r={7}
                  className={`tc-${gradientId}-surface`}
                />
                <circle
                  cx={xCenter(lastIndexWithValue)}
                  cy={yFor(p.value)}
                  r={5}
                  className={`tc-${gradientId}-mark`}
                />
                <text
                  x={xCenter(lastIndexWithValue)}
                  y={yFor(p.value) - 10}
                  textAnchor="middle"
                  fontSize={11}
                  fontWeight={600}
                  className={`tc-${gradientId}-axis-text`}
                >
                  {formatValue(p.value)}
                </text>
              </g>
            );
          })()}

        {hoverIndex !== null && points[hoverIndex].value !== null && (
          <g pointerEvents="none">
            <line
              x1={xCenter(hoverIndex)}
              x2={xCenter(hoverIndex)}
              y1={PADDING.top}
              y2={PADDING.top + PLOT_HEIGHT}
              className={`tc-${gradientId}-grid`}
              strokeWidth={1}
            />
            <circle
              cx={xCenter(hoverIndex)}
              cy={yFor(points[hoverIndex].value as number)}
              r={5}
              className={`tc-${gradientId}-mark`}
            />
            {(() => {
              const p = points[hoverIndex];
              const value = p.value as number;
              const text = `${p.label} ${formatValue(value)}`;
              const boxWidth = 16 + text.length * 6;
              const rawX = xCenter(hoverIndex) - boxWidth / 2;
              const boxX = Math.min(
                Math.max(rawX, PADDING.left),
                WIDTH - PADDING.right - boxWidth
              );
              const boxY = Math.max(yFor(value) - 34, PADDING.top);
              return (
                <g>
                  <rect
                    x={boxX}
                    y={boxY}
                    width={boxWidth}
                    height={20}
                    rx={4}
                    className={`tc-${gradientId}-mark`}
                  />
                  <text
                    x={boxX + boxWidth / 2}
                    y={boxY + 10}
                    textAnchor="middle"
                    dominantBaseline="middle"
                    fontSize={11}
                    fontWeight={600}
                    fill="#ffffff"
                  >
                    {text}
                  </text>
                </g>
              );
            })()}
          </g>
        )}

        {points.map((p, i) => (
          <rect
            key={`hit-${p.label}`}
            x={PADDING.left + bandWidth * i}
            y={PADDING.top}
            width={bandWidth}
            height={PLOT_HEIGHT}
            fill="transparent"
            onPointerEnter={() => setHoverIndex(i)}
            onPointerLeave={() => setHoverIndex(null)}
            onFocus={() => setHoverIndex(i)}
            onBlur={() => setHoverIndex(null)}
            tabIndex={p.value !== null ? 0 : -1}
          />
        ))}
      </svg>

      <details className="mt-2">
        <summary className="cursor-pointer text-xs text-zinc-500 dark:text-zinc-400">
          表で見る
        </summary>
        <table className="mt-2 w-full text-left text-xs">
          <thead>
            <tr className="text-zinc-500 dark:text-zinc-400">
              <th className="py-1 pr-2 font-normal">週</th>
              <th className="py-1 font-normal">値</th>
            </tr>
          </thead>
          <tbody>
            {points.map((p) => (
              <tr key={p.label}>
                <td className="py-1 pr-2 tabular-nums">{p.label}</td>
                <td className="py-1 tabular-nums">
                  {p.value !== null ? formatValue(p.value) : "-"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </div>
  );
}
