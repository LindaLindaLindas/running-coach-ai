"use server";

import { revalidatePath } from "next/cache";
import { createRun, deleteRun } from "@/app/lib/runs";

function toOptionalInt(value: FormDataEntryValue | null): number | null {
  if (value === null) return null;
  const trimmed = String(value).trim();
  if (trimmed === "") return null;
  const parsed = Number(trimmed);
  return Number.isFinite(parsed) ? Math.round(parsed) : null;
}

export type CreateRunFormValues = {
  date: string;
  distanceKm: string;
  hours: string;
  minutes: string;
  seconds: string;
  avgHeartRate: string;
  cadenceSpm: string;
  groundContactTimeMs: string;
  notes: string;
};

export type CreateRunState = {
  error: string | null;
  values: CreateRunFormValues;
};

function fieldStr(formData: FormData, key: keyof CreateRunFormValues): string {
  const value = formData.get(key);
  return value === null ? "" : String(value);
}

// React resets a <form> after its action resolves without throwing, regardless of
// whether the action reports a validation error. Echoing the submitted values back
// as `values` lets the form's `defaultValue`s repopulate instead of the reset
// clearing whatever the user just typed.
export async function createRunAction(
  prevState: CreateRunState,
  formData: FormData
): Promise<CreateRunState> {
  const values: CreateRunFormValues = {
    date: fieldStr(formData, "date"),
    distanceKm: fieldStr(formData, "distanceKm"),
    hours: fieldStr(formData, "hours"),
    minutes: fieldStr(formData, "minutes"),
    seconds: fieldStr(formData, "seconds"),
    avgHeartRate: fieldStr(formData, "avgHeartRate"),
    cadenceSpm: fieldStr(formData, "cadenceSpm"),
    groundContactTimeMs: fieldStr(formData, "groundContactTimeMs"),
    notes: fieldStr(formData, "notes"),
  };

  const distanceKm = Number(values.distanceKm);
  const hours = Number(values.hours || 0);
  const minutes = Number(values.minutes || 0);
  const seconds = Number(values.seconds || 0);
  const durationSec = Math.round(hours * 3600 + minutes * 60 + seconds);

  if (
    !values.date ||
    !Number.isFinite(distanceKm) ||
    distanceKm <= 0 ||
    durationSec <= 0
  ) {
    return { error: "日付・距離・時間は必須です", values };
  }

  createRun({
    date: values.date,
    distanceKm,
    durationSec,
    avgHeartRate: toOptionalInt(formData.get("avgHeartRate")),
    cadenceSpm: toOptionalInt(formData.get("cadenceSpm")),
    groundContactTimeMs: toOptionalInt(formData.get("groundContactTimeMs")),
    notes: String(formData.get("notes") ?? "").trim() || null,
  });

  revalidatePath("/");
  revalidatePath("/runs");

  return {
    error: null,
    values: {
      date: values.date,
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

export async function deleteRunAction(formData: FormData) {
  const id = Number(formData.get("id"));
  if (!Number.isFinite(id)) return;

  deleteRun(id);

  revalidatePath("/");
  revalidatePath("/runs");
}
