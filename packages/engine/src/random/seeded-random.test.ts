import { describe, expect, it } from "vitest";
import { SeededRandom } from "./seeded-random.js";

describe("SeededRandom", () => {
  it("produces the same sequence for the same numeric seed", () => {
    const first = new SeededRandom(12345);
    const second = new SeededRandom(12345);

    const firstSequence = Array.from(
      { length: 10 },
      () => first.next(),
    );

    const secondSequence = Array.from(
      { length: 10 },
      () => second.next(),
    );

    expect(firstSequence).toEqual(secondSequence);
  });

  it("produces the same sequence for the same string seed", () => {
    const first = new SeededRandom("timeshift-demo");
    const second = new SeededRandom("timeshift-demo");

    expect(first.next()).toBe(second.next());
    expect(first.next()).toBe(second.next());
  });

  it("produces different sequences for different seeds", () => {
    const first = new SeededRandom(100);
    const second = new SeededRandom(200);

    expect(first.next()).not.toBe(second.next());
  });

  it("only produces values between zero and one", () => {
    const random = new SeededRandom("range-test");

    for (let i = 0; i < 1000; i++) {
      const value = random.next();

      expect(value).toBeGreaterThanOrEqual(0);
      expect(value).toBeLessThan(1);
    }
  });

  it("can reset to its original sequence", () => {
    const random = new SeededRandom("reset-test");

    const first = random.next();
    random.next();
    random.reset("reset-test");

    expect(random.next()).toBe(first);
  });

  it("rejects non-finite numeric seeds", () => {
    expect(() => new SeededRandom(Number.NaN)).toThrow();
    expect(() => new SeededRandom(Number.POSITIVE_INFINITY)).toThrow();
  });
});
