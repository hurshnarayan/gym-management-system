import { describe, expect, test } from "bun:test";
import {
  addMonthsToIsoDate,
  validateMembershipInput,
  validatePaymentInput,
  validatePlanInput,
  validateTrainerInput,
} from "../src/utils/validation";

describe("date helpers", () => {
  test("adds months cleanly and clamps month-end overflow", () => {
    expect(addMonthsToIsoDate("2026-09-01", 12)).toBe("2027-09-01");
    expect(addMonthsToIsoDate("2026-01-31", 1)).toBe("2026-02-28");
    expect(addMonthsToIsoDate("2024-01-31", 1)).toBe("2024-02-29");
  });
});

describe("plan validation", () => {
  test("accepts valid plan input", () => {
    const res = validatePlanInput({
      name: "Quarterly Pro",
      duration_months: 3,
      price: 4000,
      description: "Three month access",
      is_active: true,
    });
    expect(res.ok).toBe(true);
  });

  test("rejects negative price and non-positive duration", () => {
    const res = validatePlanInput({
      name: "",
      duration_months: 0,
      price: -50,
    });
    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.errors.length).toBe(3);
    }
  });
});

describe("trainer validation", () => {
  test("accepts valid trainer and normalizes email", () => {
    const res = validateTrainerInput({
      full_name: "Arjun Mehta",
      specialty: "Strength",
      phone: "+91 98450 11223",
      email: "ARJUN@GYM.IN",
      status: "Active",
    });
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.data.email).toBe("arjun@gym.in");
    }
  });

  test("rejects invalid email and invalid status", () => {
    const res = validateTrainerInput({
      full_name: "Arjun",
      specialty: "Strength",
      phone: "123",
      email: "not-an-email",
      status: "Retired",
    });
    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.errors.length).toBe(3);
    }
  });
});

describe("membership validation", () => {
  test("rejects end_date earlier than start_date", () => {
    const res = validateMembershipInput({
      member_name: "Harsh Narayan",
      email: "harsh@bmsit.in",
      phone: "+91 99001 10001",
      plan_id: 1,
      trainer_id: null,
      start_date: "2026-10-10",
      end_date: "2026-09-01",
      status: "Active",
    });
    expect(res.ok).toBe(false);
  });
});

describe("payment validation", () => {
  test("generates reference_no when omitted and enforces positive amount", () => {
    const valid = validatePaymentInput({
      membership_id: 1,
      plan_id: 2,
      amount: 4000,
      payment_date: "2026-12-28",
      payment_method: "UPI",
      status: "Paid",
    });
    expect(valid.ok).toBe(true);
    if (valid.ok) {
      expect(valid.data.reference_no.startsWith("PAY-20261228-")).toBe(true);
    }

    const invalid = validatePaymentInput({
      membership_id: 1,
      plan_id: 2,
      amount: 0,
      payment_date: "2026-13-45",
      payment_method: "Crypto",
      status: "Paid",
    });
    expect(invalid.ok).toBe(false);
  });
});
