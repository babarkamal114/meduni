/** Minutes in words a learner can plan with: "12 min", "about 1½ hours". */
export function roughTime(minutes: number): string {
  if (minutes < 60) return `${Math.max(1, Math.round(minutes))} min`;
  const halves = Math.round(minutes / 30);
  const whole = Math.floor(halves / 2);
  return `about ${whole}${halves % 2 ? '½' : ''} ${halves === 2 ? 'hour' : 'hours'}`;
}
