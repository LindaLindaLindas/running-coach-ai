import Link from "next/link";
import {
  analyzeRuns,
  formatPace,
  suggestNextWorkout,
  weeklyTrends,
} from "@/app/lib/coach";
import { getAllRuns } from "@/app/lib/runs";
import { TrendChart } from "@/app/components/TrendChart";

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-zinc-200 p-4 dark:border-zinc-800">
      <p className="text-xs text-zinc-500">{label}</p>
      <p className="mt-1 text-lg font-semibold">{value}</p>
    </div>
  );
}

export default async function Home() {
  const runs = getAllRuns();
  const analysis = analyzeRuns(runs);
  const suggestion = suggestNextWorkout(runs);
  const trends = weeklyTrends(runs);

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-8 px-6 py-12">
      <header>
        <h1 className="text-2xl font-semibold">ダッシュボード</h1>
        <p className="mt-1 text-sm text-zinc-500">
          直近の走行データから次回メニューを提案します
        </p>
      </header>

      <section className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <Stat
          label="直近7日間"
          value={`${analysis.last7DaysDistanceKm.toFixed(1)} km`}
        />
        <Stat
          label="前週比"
          value={
            analysis.weeklyChangePercent !== null
              ? `${analysis.weeklyChangePercent > 0 ? "+" : ""}${analysis.weeklyChangePercent.toFixed(0)}%`
              : "-"
          }
        />
        <Stat
          label="急性:慢性負荷比"
          value={
            analysis.acuteChronicRatio !== null
              ? analysis.acuteChronicRatio.toFixed(2)
              : "-"
          }
        />
        <Stat
          label="平均ペース(4週)"
          value={
            analysis.averagePaceSecPerKm !== null
              ? formatPace(analysis.averagePaceSecPerKm)
              : "-"
          }
        />
      </section>

      <section className="rounded-xl border border-zinc-200 p-6 dark:border-zinc-800">
        <h2 className="text-lg font-semibold">次回おすすめメニュー</h2>
        <p className="mt-2 text-2xl font-bold">{suggestion.label}</p>
        {suggestion.distanceKm !== null && (
          <p className="text-sm text-zinc-500">
            目安距離: {suggestion.distanceKm} km
          </p>
        )}
        <p className="text-sm text-zinc-500">{suggestion.paceGuidance}</p>
        <ul className="mt-4 list-disc space-y-1 pl-5 text-sm text-zinc-600 dark:text-zinc-400">
          {suggestion.reasons.map((reason, i) => (
            <li key={i}>{reason}</li>
          ))}
        </ul>
      </section>

      <section>
        <h2 className="text-lg font-semibold">推移(直近8週)</h2>
        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <TrendChart
            title="週間走行距離"
            kind="bar"
            unit="km"
            points={trends.map((t) => ({ label: t.label, value: t.distanceKm }))}
            emptyMessage="まだ記録がありません"
          />
          <TrendChart
            title="週平均ペース"
            kind="line"
            unit="pace"
            points={trends.map((t) => ({
              label: t.label,
              value: t.avgPaceSecPerKm,
            }))}
            emptyMessage="まだ記録がありません"
          />
        </div>
      </section>

      <Link
        href="/runs"
        className="w-fit rounded-full bg-foreground px-5 py-2 text-sm font-medium text-background transition-colors hover:bg-[#383838] dark:hover:bg-[#ccc]"
      >
        記録を追加・確認する
      </Link>
    </div>
  );
}
