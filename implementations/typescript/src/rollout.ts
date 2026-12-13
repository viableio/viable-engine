export function isInRollout(fraction: number, percentage: number): boolean {
  return fraction < percentage / 100;
}
