"use client";

import { useActionState } from "react";
import { createRunAction, type CreateRunState } from "@/app/lib/actions";

function buildInitialState(today: string): CreateRunState {
  return {
    error: null,
    values: {
      date: today,
      distanceKm: "",
      hours: "0",
      minutes: "0",
      seconds: "0",
      avgHeartRate: "",
      cadenceSpm: "",
      groundContactTimeMs: "",
      notes: "",
    },
  };
}

export function RunForm({ today }: { today: string }) {
  const [state, formAction] = useActionState(
    createRunAction,
    buildInitialState(today)
  );
  const { values } = state;

  return (
    <form
      action={formAction}
      className="mt-6 flex flex-col gap-4 rounded-xl border border-zinc-200 p-6 dark:border-zinc-800"
    >
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
        <label className="flex flex-col gap-1 text-sm">
          日付
          <input
            type="date"
            name="date"
            defaultValue={values.date}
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
            defaultValue={values.distanceKm}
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
              defaultValue={values.hours}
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
              defaultValue={values.minutes}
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
              defaultValue={values.seconds}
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
            defaultValue={values.avgHeartRate}
            className="rounded border border-zinc-300 px-2 py-1 dark:border-zinc-700 dark:bg-zinc-900"
          />
        </label>
        <label className="flex flex-col gap-1 text-sm">
          ピッチ (spm)
          <input
            type="number"
            name="cadenceSpm"
            min="0"
            defaultValue={values.cadenceSpm}
            className="rounded border border-zinc-300 px-2 py-1 dark:border-zinc-700 dark:bg-zinc-900"
          />
        </label>
        <label className="flex flex-col gap-1 text-sm">
          接地時間 (ms)
          <input
            type="number"
            name="groundContactTimeMs"
            min="0"
            defaultValue={values.groundContactTimeMs}
            className="rounded border border-zinc-300 px-2 py-1 dark:border-zinc-700 dark:bg-zinc-900"
          />
        </label>
      </div>

      <label className="flex flex-col gap-1 text-sm">
        体感メモ
        <textarea
          name="notes"
          rows={3}
          defaultValue={values.notes}
          className="rounded border border-zinc-300 px-2 py-1 dark:border-zinc-700 dark:bg-zinc-900"
        />
      </label>

      {state.error && (
        <p className="text-sm text-red-600 dark:text-red-400" aria-live="polite">
          {state.error}
        </p>
      )}

      <button
        type="submit"
        className="mt-2 w-fit rounded-full bg-foreground px-5 py-2 text-sm font-medium text-background transition-colors hover:bg-[#383838] dark:hover:bg-[#ccc]"
      >
        記録を追加
      </button>
    </form>
  );
}
