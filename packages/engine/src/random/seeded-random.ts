/**
 * A small deterministic pseudo-random number generator.
 *
 * The same seed always produces the same sequence.
 * This is intended for simulation/testing, not cryptography.
 */

function hashSeed(seed: number | string): number {
  if (typeof seed === "number") {
    if (!Number.isFinite(seed)) {
      throw new Error("Seed must be a finite number.");
    }

    return seed >>> 0;
  }

  let hash = 2166136261;

  for (let i = 0; i < seed.length; i++) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }

  return hash >>> 0;
}

export class SeededRandom {
  private state: number;

  constructor(seed: number | string) {
    this.state = hashSeed(seed);
  }

  next(): number {
    let value = (this.state += 0x6d2b79f5);

    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);

    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  }

  snapshot(): number {
    return this.state >>> 0;
  }

  reset(seed: number | string): void {
    this.state = hashSeed(seed);
  }
}
