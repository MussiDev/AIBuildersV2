import { describe, it, expect } from "vitest";
import Decimal from "decimal.js";
import {
  money,
  add,
  subtract,
  sum,
  compare,
  equals,
  isPositive,
  hasValidScale,
  isValidAmount,
  toStorageString,
  formatEsAr,
} from "../src/money/decimal";

describe("money() constructor", () => {
  it("builds a Decimal from a string without float error", () => {
    expect(money("0.1").plus(money("0.2")).toString()).toBe("0.3");
  });

  it("accepts an existing Decimal", () => {
    expect(money(new Decimal("5")).toString()).toBe("5");
  });
});

describe("add / subtract / sum — no floating point drift (RNF-11)", () => {
  it("0.1 + 0.2 === 0.30 exactly", () => {
    expect(toStorageString(add("0.1", "0.2"))).toBe("0.30");
  });

  it("subtract keeps precision", () => {
    expect(toStorageString(subtract("100.00", "0.03"))).toBe("99.97");
  });

  it("sum of many values is exact", () => {
    expect(toStorageString(sum(["3.33", "3.33", "3.34"]))).toBe("10.00");
  });

  it("sum of empty list is zero", () => {
    expect(toStorageString(sum([]))).toBe("0.00");
  });
});

describe("compare / equals", () => {
  it("compare returns -1, 0, 1", () => {
    expect(compare("1.00", "2.00")).toBe(-1);
    expect(compare("2.00", "2.00")).toBe(0);
    expect(compare("3.00", "2.00")).toBe(1);
  });

  it("equals ignores trailing-zero representation", () => {
    expect(equals("2.5", "2.50")).toBe(true);
  });
});

describe("isPositive (FR-028)", () => {
  it("true for > 0", () => {
    expect(isPositive("0.01")).toBe(true);
  });
  it("false for zero and negatives", () => {
    expect(isPositive("0")).toBe(false);
    expect(isPositive("-1.00")).toBe(false);
  });
});

describe("hasValidScale (FR-030: <= 2 decimals)", () => {
  it("true for 0, 1 or 2 decimals", () => {
    expect(hasValidScale("10")).toBe(true);
    expect(hasValidScale("10.5")).toBe(true);
    expect(hasValidScale("10.55")).toBe(true);
  });
  it("false for 3+ decimals", () => {
    expect(hasValidScale("10.555")).toBe(false);
  });
});

describe("isValidAmount (FR-028 + FR-030)", () => {
  it("true only when > 0 and <= 2 decimals", () => {
    expect(isValidAmount("250.00")).toBe(true);
    expect(isValidAmount("0.01")).toBe(true);
  });
  it("false for zero, negative, too many decimals, or non-numeric", () => {
    expect(isValidAmount("0")).toBe(false);
    expect(isValidAmount("-5.00")).toBe(false);
    expect(isValidAmount("1.234")).toBe(false);
    expect(isValidAmount("abc")).toBe(false);
    expect(isValidAmount("")).toBe(false);
  });
});

describe("toStorageString — canonical NUMERIC(19,2) form", () => {
  it("always renders exactly two decimals", () => {
    expect(toStorageString("5")).toBe("5.00");
    expect(toStorageString("5.5")).toBe("5.50");
    expect(toStorageString("5.499")).toBe("5.50"); // ROUND_HALF_UP
  });
});

describe("formatEsAr — presentation only (es-AR)", () => {
  it("uses '.' for thousands and ',' for decimals", () => {
    expect(formatEsAr("1234.5")).toBe("1.234,50");
  });
});
