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

export async function createRunAction(formData: FormData) {
  const date = String(formData.get("date") ?? "");
  const distanceKm = Number(formData.get("distanceKm"));
  const hours = Number(formData.get("hours") ?? 0);
  const minutes = Number(formData.get("minutes") ?? 0);
  const seconds = Number(formData.get("seconds") ?? 0);
  const durationSec = Math.round(hours * 3600 + minutes * 60 + seconds);

  if (
    !date ||
    !Number.isFinite(distanceKm) ||
    distanceKm <= 0 ||
    durationSec <= 0
  ) {
    throw new Error("日付・距離・時間は必須です");
  }

  createRun({
    date,
    distanceKm,
    durationSec,
    avgHeartRate: toOptionalInt(formData.get("avgHeartRate")),
    cadenceSpm: toOptionalInt(formData.get("cadenceSpm")),
    groundContactTimeMs: toOptionalInt(formData.get("groundContactTimeMs")),
    notes: String(formData.get("notes") ?? "").trim() || null,
  });

  revalidatePath("/");
  revalidatePath("/runs");
}

export async function deleteRunAction(formData: FormData) {
  const id = Number(formData.get("id"));
  if (!Number.isFinite(id)) return;

  deleteRun(id);

  revalidatePath("/");
  revalidatePath("/runs");
}
