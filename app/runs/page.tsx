import { deleteRunAction } from "@/app/lib/actions";
import { formatPace, paceSecPerKm } from "@/app/lib/coach";
import { getAllRuns } from "@/app/lib/runs";
import { RunForm } from "@/app/runs/RunForm";

function formatDuration(sec: number): string {
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = Math.round(sec % 60);
  if (h > 0) {
    return `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  }
  return `${m}:${String(s).padStart(2, "0")}`;
}

export default async function RunsPage() {
  const runs = getAllRuns();
  const today = new Date().toISOString().slice(0, 10);

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-10 px-6 py-12">
      <section>
        <h1 className="text-2xl font-semibold">ランニング記録を追加</h1>
        <RunForm today={today} />
      </section>

      <section>
        <h2 className="text-xl font-semibold">記録一覧</h2>
        {runs.length === 0 ? (
          <p className="mt-4 text-sm text-zinc-500">まだ記録がありません。</p>
        ) : (
          <ul className="mt-4 flex flex-col gap-3">
            {runs.map((run) => (
              <li
                key={run.id}
                className="flex flex-col gap-2 rounded-xl border border-zinc-200 p-4 dark:border-zinc-800"
              >
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <span className="font-medium">{run.date}</span>
                  <span className="text-sm text-zinc-500">
                    {run.distanceKm}km ・ {formatDuration(run.durationSec)} ・{" "}
                    {formatPace(paceSecPerKm(run))}
                  </span>
                </div>
                <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-zinc-500">
                  {run.avgHeartRate !== null && (
                    <span>平均心拍 {run.avgHeartRate}bpm</span>
                  )}
                  {run.cadenceSpm !== null && (
                    <span>ピッチ {run.cadenceSpm}spm</span>
                  )}
                  {run.groundContactTimeMs !== null && (
                    <span>接地時間 {run.groundContactTimeMs}ms</span>
                  )}
                </div>
                {run.notes && (
                  <p className="text-sm text-zinc-600 dark:text-zinc-400">
                    {run.notes}
                  </p>
                )}
                <form action={deleteRunAction} className="self-end">
                  <input type="hidden" name="id" value={run.id} />
                  <button
                    type="submit"
                    className="text-sm text-red-600 hover:underline dark:text-red-400"
                  >
                    削除
                  </button>
                </form>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
