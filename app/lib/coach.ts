import type { Run } from "@/app/lib/runs";

export type SuggestionType = "rest" | "easy" | "tempo" | "interval" | "long";

export type Suggestion = {
  type: SuggestionType;
  label: string;
  distanceKm: number | null;
  paceGuidance: string;
  reasons: string[];
};

export type Analysis = {
  last7DaysDistanceKm: number;
  prev7DaysDistanceKm: number;
  chronicWeeklyAvgKm: number;
  acuteChronicRatio: number | null;
  weeklyChangePercent: number | null;
  averagePaceSecPerKm: number | null;
  lastRun: Run | null;
  lastRunPaceSecPerKm: number | null;
  lastRunIsHard: boolean;
};

const DAY_MS = 24 * 60 * 60 * 1000;

function startOfDay(date: Date): Date {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
}

/** Whole days between `today` and a run's `date` (0 = today, 1 = yesterday, ...). */
export function daysAgo(dateStr: string, today: Date): number {
  const runDate = startOfDay(new Date(`${dateStr}T00:00:00`));
  const ref = startOfDay(today);
  return Math.round((ref.getTime() - runDate.getTime()) / DAY_MS);
}

export function paceSecPerKm(run: Run): number {
  return run.durationSec / run.distanceKm;
}

export function formatPace(secPerKm: number): string {
  const min = Math.floor(secPerKm / 60);
  const sec = Math.round(secPerKm % 60);
  return `${min}:${String(sec).padStart(2, "0")} /km`;
}

function sumDistance(runs: Run[]): number {
  return runs.reduce((sum, r) => sum + r.distanceKm, 0);
}

export function analyzeRuns(runs: Run[], today: Date = new Date()): Analysis {
  const sorted = [...runs].sort((a, b) => (a.date < b.date ? -1 : 1));

  const inRange = (minDaysAgo: number, maxDaysAgo: number) =>
    sorted.filter((r) => {
      const d = daysAgo(r.date, today);
      return d >= minDaysAgo && d < maxDaysAgo;
    });

  const last7 = inRange(0, 7);
  const prev7 = inRange(7, 14);
  const last28 = inRange(0, 28);

  const last7DaysDistanceKm = sumDistance(last7);
  const prev7DaysDistanceKm = sumDistance(prev7);
  const chronicWeeklyAvgKm = sumDistance(last28) / 4;

  const acuteChronicRatio =
    chronicWeeklyAvgKm > 0 ? last7DaysDistanceKm / chronicWeeklyAvgKm : null;

  const weeklyChangePercent =
    prev7DaysDistanceKm > 0
      ? ((last7DaysDistanceKm - prev7DaysDistanceKm) / prev7DaysDistanceKm) * 100
      : null;

  const pacedRuns = last28.filter((r) => r.distanceKm > 0);
  const averagePaceSecPerKm =
    pacedRuns.length > 0
      ? pacedRuns.reduce((sum, r) => sum + paceSecPerKm(r), 0) / pacedRuns.length
      : null;

  const lastRun = sorted.length > 0 ? sorted[sorted.length - 1] : null;
  const lastRunPaceSecPerKm = lastRun ? paceSecPerKm(lastRun) : null;

  // A run counts as "hard" when its pace is at least 8% faster than the trailing 4-week average pace.
  const lastRunIsHard =
    lastRunPaceSecPerKm !== null &&
    averagePaceSecPerKm !== null &&
    lastRunPaceSecPerKm < averagePaceSecPerKm * 0.92;

  return {
    last7DaysDistanceKm,
    prev7DaysDistanceKm,
    chronicWeeklyAvgKm,
    acuteChronicRatio,
    weeklyChangePercent,
    averagePaceSecPerKm,
    lastRun,
    lastRunPaceSecPerKm,
    lastRunIsHard,
  };
}

export type WeeklyTrendPoint = {
  /** ISO date (YYYY-MM-DD) of the earliest day in this 7-day window. */
  weekStart: string;
  /** Short "M/D" label for chart axes. */
  label: string;
  distanceKm: number;
  avgPaceSecPerKm: number | null;
};

/**
 * Buckets runs into `weeks` trailing 7-day windows (oldest first) for trend
 * charts. Uses the same "days ago" bucketing as `analyzeRuns` rather than
 * calendar weeks, so a single week's worth of history still produces one point.
 */
export function weeklyTrends(
  runs: Run[],
  weeks: number = 8,
  today: Date = new Date()
): WeeklyTrendPoint[] {
  const points: WeeklyTrendPoint[] = [];

  for (let w = weeks - 1; w >= 0; w--) {
    const minDaysAgo = w * 7;
    const maxDaysAgo = minDaysAgo + 7;
    const weekRuns = runs.filter((r) => {
      const d = daysAgo(r.date, today);
      return d >= minDaysAgo && d < maxDaysAgo;
    });

    const distanceKm = sumDistance(weekRuns);
    const pacedRuns = weekRuns.filter((r) => r.distanceKm > 0);
    const avgPaceSecPerKm =
      pacedRuns.length > 0
        ? pacedRuns.reduce((sum, r) => sum + paceSecPerKm(r), 0) /
          pacedRuns.length
        : null;

    const weekStartDate = startOfDay(today);
    weekStartDate.setDate(weekStartDate.getDate() - (maxDaysAgo - 1));

    points.push({
      weekStart: weekStartDate.toISOString().slice(0, 10),
      label: `${weekStartDate.getMonth() + 1}/${weekStartDate.getDate()}`,
      distanceKm: Math.round(distanceKm * 10) / 10,
      avgPaceSecPerKm,
    });
  }

  return points;
}

/**
 * Explainable, rule-based next-workout suggestion. Every branch attaches the
 * concrete numbers that triggered it to `reasons` so the recommendation can
 * be justified to the user, not just asserted.
 */
export function suggestNextWorkout(
  runs: Run[],
  today: Date = new Date()
): Suggestion {
  if (runs.length === 0) {
    return {
      type: "easy",
      label: "イージーラン",
      distanceKm: 3,
      paceGuidance: "会話ができるくらいの余裕のあるペース",
      reasons: [
        "まだ記録がないため、まずは無理のない距離で体を慣らしましょう",
      ],
    };
  }

  const analysis = analyzeRuns(runs, today);
  const {
    acuteChronicRatio,
    weeklyChangePercent,
    lastRun,
    lastRunIsHard,
    averagePaceSecPerKm,
    last7DaysDistanceKm,
  } = analysis;

  const daysSinceLastRun = lastRun ? daysAgo(lastRun.date, today) : Infinity;
  const reasons: string[] = [];

  // Rule 1: acute:chronic load ratio too high -> injury-risk guardrail.
  if (acuteChronicRatio !== null && acuteChronicRatio > 1.5) {
    reasons.push(
      `直近7日間の走行距離(${last7DaysDistanceKm.toFixed(
        1
      )}km)が直近4週平均の${acuteChronicRatio.toFixed(
        2
      )}倍で、目安の1.5倍を超えています(急性:慢性負荷比が高く、ケガのリスクが上がっている状態です)`
    );
    return {
      type: "rest",
      label: "休養 または ごく軽いジョグ",
      distanceKm: null,
      paceGuidance: "走る場合はごく短時間・ゆっくりのみ",
      reasons,
    };
  }

  // Rule 2: yesterday/today was a hard effort -> prioritize recovery.
  if (lastRunIsHard && daysSinceLastRun <= 1) {
    reasons.push(
      "直近のランは平均ペースより明らかに速く、負荷の高い(ハード)走行と判定しました"
    );
    return {
      type: "easy",
      label: "リカバリー(イージー)ラン",
      distanceKm:
        Math.round(Math.max(3, (last7DaysDistanceKm / 7) * 0.6) * 10) / 10,
      paceGuidance:
        averagePaceSecPerKm !== null
          ? `${formatPace(averagePaceSecPerKm * 1.15)} より遅いペース`
          : "会話ができるくらいの余裕のあるペース",
      reasons,
    };
  }

  // Rule 3: weekly distance jumped more than the "10% rule" guideline.
  if (weeklyChangePercent !== null && weeklyChangePercent > 10) {
    reasons.push(
      `週間走行距離が前週比+${weeklyChangePercent.toFixed(
        0
      )}%で、故障予防の目安とされる「10%ルール」を超える増加です`
    );
    return {
      type: "easy",
      label: "イージーラン(距離は増やさない)",
      distanceKm: Math.round((last7DaysDistanceKm / 7) * 10) / 10,
      paceGuidance: "普段より少し抑えたペース",
      reasons,
    };
  }

  // Rule 4: load is in a healthy range and no recent hard day -> quality session.
  if (
    acuteChronicRatio !== null &&
    acuteChronicRatio >= 0.8 &&
    acuteChronicRatio <= 1.3 &&
    !lastRunIsHard
  ) {
    reasons.push(
      `急性:慢性負荷比が${acuteChronicRatio.toFixed(
        2
      )}で安定しており、直近のランも高強度ではないため質の高い練習を提案します`
    );

    const isLongDue = daysSinceLastRun >= 2 && last7DaysDistanceKm / 7 >= 4;
    if (isLongDue) {
      reasons.push(
        "直近のランから2日以上空いており、週間距離も一定量あるためロング走が適したタイミングです"
      );
      return {
        type: "long",
        label: "ロング走",
        distanceKm: Math.round(last7DaysDistanceKm * 0.35 * 10) / 10,
        paceGuidance:
          averagePaceSecPerKm !== null
            ? `${formatPace(
                averagePaceSecPerKm * 1.05
              )} 前後、後半は無理のない範囲で`
            : "イージーより少し遅いペースから",
        reasons,
      };
    }

    return {
      type: "tempo",
      label: "テンポ走",
      distanceKm:
        Math.round(Math.max(3, (last7DaysDistanceKm / 7) * 0.5) * 10) / 10,
      paceGuidance:
        averagePaceSecPerKm !== null
          ? `${formatPace(
              averagePaceSecPerKm * 0.95
            )} 前後(ややきついが持続可能なペース)`
          : "ややきついが会話が難しい程度のペース",
      reasons,
    };
  }

  // Default: nothing unusual detected, keep steady.
  reasons.push(
    "直近の負荷・ペースに大きな偏りがないため、通常のイージーランで様子を見ましょう"
  );
  return {
    type: "easy",
    label: "イージーラン",
    distanceKm: Math.round(Math.max(3, last7DaysDistanceKm / 7) * 10) / 10,
    paceGuidance:
      averagePaceSecPerKm !== null
        ? `${formatPace(averagePaceSecPerKm * 1.1)} より遅いペース`
        : "会話ができるくらいの余裕のあるペース",
    reasons,
  };
}
