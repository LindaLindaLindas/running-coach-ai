import { createRunAction, deleteRunAction } from "@/app/lib/actions";
import { formatPace, paceSecPerKm } from "@/app/lib/coach";
import { getAllRuns } from "@/app/lib/runs";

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
        <form
          action={createRunAction}
          className="mt-6 flex flex-col gap-4 rounded-xl border border-zinc-200 p-6 dark:border-zinc-800"
        >
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
            <label className="flex flex-col gap-1 text-sm">
              日付
              <input
                type="date"
                name="date"
                defaultValue={today}
                required
                className="rounded border border-zinc-300 px-2 py-1 dark:border-zinc-700 dark:bg-zinc-900"
              />
            </label>
            <label className="flex flex-col gap-1 text-sm">
              距離 (km)
              <input
                type="number"
                name="distanceKm"
                step="0.01"
                min="0.01"
                required
                className="rounded border border-zinc-300 px-2 py-1 dark:border-zinc-700 dark:bg-zinc-900"
              />
            </label>
          </div>

          <fieldset className="flex flex-col gap-1 text-sm">
            <legend className="mb-1">時間</legend>
            <div className="grid grid-cols-3 gap-4">
              <label className="flex flex-col gap-1">
                時
                <input
                  type="number"
                  name="hours"
                  min="0"
                  defaultValue={0}
                  className="rounded border border-zinc-300 px-2 py-1 dark:border-zinc-700 dark:bg-zinc-900"
                />
              </label>
              <label className="flex flex-col gap-1">
                分
                <input
                  type="number"
                  name="minutes"
                  min="0"
                  max="59"
                  defaultValue={0}
                  className="rounded border border-zinc-300 px-2 py-1 dark:border-zinc-700 dark:bg-zinc-900"
                />
              </label>
              <label className="flex flex-col gap-1">
                秒
                <input
                  type="number"
                  name="seconds"
                  min="0"
                  max="59"
                  defaultValue={0}
                  className="rounded border border-zinc-300 px-2 py-1 dark:border-zinc-700 dark:bg-zinc-900"
                />
              </label>
            </div>
          </fieldset>

          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
            <label className="flex flex-col gap-1 text-sm">
              平均心拍 (bpm)
              <input
                type="number"
                name="avgHeartRate"
                min="0"
                className="rounded border border-zinc-300 px-2 py-1 dark:border-zinc-700 dark:bg-zinc-900"
              />
            </label>
            <label className="flex flex-col gap-1 text-sm">
              ピッチ (spm)
              <input
                type="number"
                name="cadenceSpm"
                min="0"
                className="rounded border border-zinc-300 px-2 py-1 dark:border-zinc-700 dark:bg-zinc-900"
              />
            </label>
            <label className="flex flex-col gap-1 text-sm">
              接地時間 (ms)
              <input
                type="number"
                name="groundContactTimeMs"
                min="0"
                className="rounded border border-zinc-300 px-2 py-1 dark:border-zinc-700 dark:bg-zinc-900"
              />
            </label>
          </div>

          <label className="flex flex-col gap-1 text-sm">
            体感メモ
            <textarea
              name="notes"
              rows={3}
              className="rounded border border-zinc-300 px-2 py-1 dark:border-zinc-700 dark:bg-zinc-900"
            />
          </label>

          <button
            type="submit"
            className="mt-2 w-fit rounded-full bg-foreground px-5 py-2 text-sm font-medium text-background transition-colors hover:bg-[#383838] dark:hover:bg-[#ccc]"
          >
            記録を追加
          </button>
        </form>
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
