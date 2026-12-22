export type SpacedRating = "Easy" | "Medium" | "Difficult";

export interface SpacedRepetitionState {
  repetitions: number;
  intervalDays: number;
  easeFactor: number;
  nextReviewAt: string;
}

/**
 * Computes the next SM-2 spaced repetition review interval from a rating.
 */
export function computeNextReview(
  current: {
    repetitions?: number;
    intervalDays?: number;
    easeFactor?: number;
  },
  rating: SpacedRating,
  now = new Date()
): SpacedRepetitionState {
  const quality = rating === "Easy" ? 5 : rating === "Medium" ? 3 : 1;
  let repetitions = current.repetitions ?? 0;
  let intervalDays = current.intervalDays ?? 0;
  let easeFactor = current.easeFactor ?? 2.5;

  if (quality < 3) {
    repetitions = 0;
    intervalDays = 1;
  } else {
    if (repetitions === 0) {
      intervalDays = rating === "Easy" ? 3 : 1;
    } else if (repetitions === 1) {
      intervalDays = rating === "Easy" ? 6 : 3;
    } else {
      intervalDays = Math.round(intervalDays * easeFactor);
    }
    repetitions += 1;
  }

  easeFactor = Math.max(
    1.3,
    Number((easeFactor + (0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02))).toFixed(2))
  );

  const nextDate = new Date(now.getTime());
  nextDate.setDate(nextDate.getDate() + intervalDays);

  return {
    repetitions,
    intervalDays,
    easeFactor,
    nextReviewAt: nextDate.toISOString(),
  };
}
