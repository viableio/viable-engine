import assert from "node:assert/strict";
import { test } from "node:test";
import { compareSemVer, parseSemVer } from "../src/semver.ts";

test("strict SemVer syntax consumes the entire version", () => {
  for (const value of ["0.1.0", "2.1.0+007", "2.1.0-0.01a", "2.1.0--"]) {
    assert.ok(parseSemVer(value), value);
  }
  for (const value of [
    "2", "2.1", "02.1.0", "2.01.0", "2.1.00", "2.1.0-rc.01", "v2.1.0",
    "2.1.0\n", " 2.1.0", "2.1.0-é", "2.1.0+", "2.1.0-alpha..beta", 2.1,
  ]) {
    assert.equal(parseSemVer(value), undefined, String(value));
  }
});

test("SemVer precedence uses exact numeric and ASCII ordering", () => {
  const versions = [
    "2.1.0-0", "2.1.0-9007199254740992", "2.1.0-9007199254740993",
    "2.1.0-A", "2.1.0-a", "2.1.0-a.0", "2.1.0-rc.2", "2.1.0-rc.10",
    "2.1.0", "2.10.0", "9007199254740992.0.0", "9007199254740993.0.0",
  ];
  const parsed = versions.map((value) => {
    const version = parseSemVer(value);
    assert.ok(version, value);
    return version;
  });
  for (const [index, version] of parsed.entries()) {
    for (const [otherIndex, other] of parsed.entries()) {
      assert.equal(Math.sign(compareSemVer(version, other)), Math.sign(index - otherIndex));
    }
  }
  const build = parseSemVer("2.1.0+007");
  const otherBuild = parseSemVer("2.1.0+008");
  assert.ok(build && otherBuild);
  assert.equal(compareSemVer(build, otherBuild), 0);
});
