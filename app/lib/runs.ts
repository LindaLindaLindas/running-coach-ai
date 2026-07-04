import db from "@/app/lib/db";

export type Run = {
  id: number;
  date: string; // YYYY-MM-DD
  distanceKm: number;
  durationSec: number;
  avgHeartRate: number | null;
  cadenceSpm: number | null;
  groundContactTimeMs: number | null;
  notes: string | null;
  createdAt: string;
};

export type NewRun = {
  date: string;
  distanceKm: number;
  durationSec: number;
  avgHeartRate: number | null;
  cadenceSpm: number | null;
  groundContactTimeMs: number | null;
  notes: string | null;
};

type RunRow = {
  id: number;
  date: string;
  distance_km: number;
  duration_sec: number;
  avg_heart_rate: number | null;
  cadence_spm: number | null;
  ground_contact_time_ms: number | null;
  notes: string | null;
  created_at: string;
};

function rowToRun(row: RunRow): Run {
  return {
    id: row.id,
    date: row.date,
    distanceKm: row.distance_km,
    durationSec: row.duration_sec,
    avgHeartRate: row.avg_heart_rate,
    cadenceSpm: row.cadence_spm,
    groundContactTimeMs: row.ground_contact_time_ms,
    notes: row.notes,
    createdAt: row.created_at,
  };
}

export function getAllRuns(): Run[] {
  const rows = db
    .prepare("SELECT * FROM runs ORDER BY date DESC, id DESC")
    .all() as RunRow[];
  return rows.map(rowToRun);
}

export function getRecentRuns(sinceDate: string): Run[] {
  const rows = db
    .prepare("SELECT * FROM runs WHERE date >= ? ORDER BY date ASC, id ASC")
    .all(sinceDate) as RunRow[];
  return rows.map(rowToRun);
}

export function createRun(input: NewRun): void {
  db.prepare(
    `INSERT INTO runs
      (date, distance_km, duration_sec, avg_heart_rate, cadence_spm, ground_contact_time_ms, notes)
     VALUES (?, ?, ?, ?, ?, ?, ?)`
  ).run(
    input.date,
    input.distanceKm,
    input.durationSec,
    input.avgHeartRate,
    input.cadenceSpm,
    input.groundContactTimeMs,
    input.notes
  );
}

export function deleteRun(id: number): void {
  db.prepare("DELETE FROM runs WHERE id = ?").run(id);
}
