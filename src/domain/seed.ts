export const SEED_MAX_LENGTH = 32;

const SEED_PATTERN = /^[a-z0-9-]+$/;

export function isValidSeed(value: unknown): value is string {
  return (
    typeof value === "string" &&
    value.length >= 1 &&
    value.length <= SEED_MAX_LENGTH &&
    SEED_PATTERN.test(value)
  );
}
