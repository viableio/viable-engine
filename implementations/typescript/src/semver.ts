export type SemVer = {
  core: readonly string[];
  prerelease: readonly string[];
};

const FULL_VERSION = /^(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)(?:-([0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*))?(?:\+[0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*)?(?![\s\S])/;
const NUMERIC_IDENTIFIER = /^[0-9]+$/;

export function parseSemVer(value: unknown): SemVer | undefined {
  if (typeof value !== "string") return undefined;
  const match = FULL_VERSION.exec(value);
  if (match === null) return undefined;
  const [, major, minor, patch, suffix] = match;
  const prerelease = suffix?.split(".") ?? [];
  if (prerelease.some((identifier) =>
    identifier.length > 1 && identifier.startsWith("0") && NUMERIC_IDENTIFIER.test(identifier)
  )) {
    return undefined;
  }
  return { core: [major, minor, patch], prerelease };
}

function compareAscii(left: string, right: string): number {
  if (left === right) return 0;
  return left < right ? -1 : 1;
}

function compareNumeric(left: string, right: string): number {
  return left.length - right.length || compareAscii(left, right);
}

function comparePrereleaseIdentifier(left: string, right: string): number {
  const leftNumeric = NUMERIC_IDENTIFIER.test(left);
  const rightNumeric = NUMERIC_IDENTIFIER.test(right);
  if (leftNumeric !== rightNumeric) return leftNumeric ? -1 : 1;
  return leftNumeric ? compareNumeric(left, right) : compareAscii(left, right);
}

export function compareSemVer(left: SemVer, right: SemVer): number {
  for (const [index, component] of left.core.entries()) {
    const order = compareNumeric(component, right.core[index]);
    if (order !== 0) return order;
  }
  if (left.prerelease.length === 0 || right.prerelease.length === 0) {
    return Number(right.prerelease.length > 0) - Number(left.prerelease.length > 0);
  }
  for (const [index, identifier] of left.prerelease.entries()) {
    const other = right.prerelease[index];
    if (other === undefined) return 1;
    const order = comparePrereleaseIdentifier(identifier, other);
    if (order !== 0) return order;
  }
  return left.prerelease.length - right.prerelease.length;
}
