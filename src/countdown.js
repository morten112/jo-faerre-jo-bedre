// Progress measures the full maxPoints-to-zero countdown, regardless of the answer.
// Scores are whole numbers with 0 <= targetPoints <= maxPoints.
export function countdownValue(maxPoints, targetPoints, progress) {
  const position = Math.min(1, Math.max(0, progress));

  // Every answer follows the same descent, slowing as the counter approaches zero.
  // Higher scores stop earlier instead of stretching a short drop to the full duration.
  const remaining = (1 - position) ** 1.4;
  const value = Math.ceil(maxPoints * remaining);

  return Math.min(maxPoints, Math.max(targetPoints, value));
}
