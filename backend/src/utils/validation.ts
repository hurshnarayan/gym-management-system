const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;
const PHONE_REGEX = /^[+\d\s()-]{7,20}$/;

export const TRAINER_STATUSES = ["Active", "On Leave"] as const;
export const MEMBERSHIP_STATUSES = ["Active", "Expired", "Paused"] as const;
export const PAYMENT_METHODS = ["UPI", "Card", "Cash", "Net Banking"] as const;
export const PAYMENT_STATUSES = ["Paid", "Pending", "Failed"] as const;

export type TrainerStatus = (typeof TRAINER_STATUSES)[number];
export type MembershipStatus = (typeof MEMBERSHIP_STATUSES)[number];
export type PaymentMethod = (typeof PAYMENT_METHODS)[number];
export type PaymentStatus = (typeof PAYMENT_STATUSES)[number];

export interface ValidationResult<T> {
  ok: true;
  data: T;
}

export interface ValidationFailure {
  ok: false;
  errors: string[];
}

export type Validated<T> = ValidationResult<T> | ValidationFailure;

function cleanString(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function isValidIsoDate(value: string): boolean {
  if (!DATE_REGEX.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().startsWith(value);
}

/** Adds calendar months to an ISO YYYY-MM-DD date string safely. */
export function addMonthsToIsoDate(startDate: string, months: number): string {
  const [year, month, day] = startDate.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1 + months, day));
  // Clamp month overflow (e.g. Jan 31 + 1 month -> Feb 28/29)
  if (date.getUTCDate() !== day) {
    date.setUTCDate(0);
  }
  return date.toISOString().slice(0, 10);
}

export interface PlanInput {
  name: string;
  duration_months: number;
  price: number;
  description: string;
  is_active: boolean;
}

export function validatePlanInput(body: Record<string, unknown>): Validated<PlanInput> {
  const errors: string[] = [];
  const name = cleanString(body.name);
  const description = cleanString(body.description);
  const duration = Number(body.duration_months);
  const price = Number(body.price);
  const isActive = body.is_active === undefined ? true : Boolean(body.is_active);

  if (!name || name.length > 100) {
    errors.push("Plan name is required and must be at most 100 characters.");
  }
  if (!Number.isInteger(duration) || duration <= 0 || duration > 60) {
    errors.push("Duration must be a whole number between 1 and 60 months.");
  }
  if (!Number.isFinite(price) || price < 0 || price > 1000000) {
    errors.push("Price must be a valid non-negative number.");
  }
  if (description.length > 255) {
    errors.push("Description must be at most 255 characters.");
  }

  if (errors.length > 0) return { ok: false, errors };
  return {
    ok: true,
    data: {
      name,
      duration_months: duration,
      price: Number(price.toFixed(2)),
      description,
      is_active: isActive,
    },
  };
}

export interface TrainerInput {
  full_name: string;
  specialty: string;
  phone: string;
  email: string;
  status: TrainerStatus;
}

export function validateTrainerInput(body: Record<string, unknown>): Validated<TrainerInput> {
  const errors: string[] = [];
  const fullName = cleanString(body.full_name);
  const specialty = cleanString(body.specialty);
  const phone = cleanString(body.phone);
  const email = cleanString(body.email).toLowerCase();
  const status = cleanString(body.status || "Active") as TrainerStatus;

  if (!fullName || fullName.length > 120) {
    errors.push("Trainer full name is required and must be at most 120 characters.");
  }
  if (!specialty || specialty.length > 100) {
    errors.push("Specialty is required and must be at most 100 characters.");
  }
  if (!PHONE_REGEX.test(phone)) {
    errors.push("Phone number must be 7 to 20 characters using digits, spaces, +, -, or parentheses.");
  }
  if (!EMAIL_REGEX.test(email) || email.length > 150) {
    errors.push("A valid email address is required.");
  }
  if (!TRAINER_STATUSES.includes(status)) {
    errors.push(`Status must be one of: ${TRAINER_STATUSES.join(", ")}.`);
  }

  if (errors.length > 0) return { ok: false, errors };
  return {
    ok: true,
    data: { full_name: fullName, specialty, phone, email, status },
  };
}

export interface MembershipInput {
  member_name: string;
  email: string;
  phone: string;
  plan_id: number;
  trainer_id: number | null;
  start_date: string;
  end_date?: string;
  status: MembershipStatus;
}

export function validateMembershipInput(body: Record<string, unknown>): Validated<MembershipInput> {
  const errors: string[] = [];
  const memberName = cleanString(body.member_name);
  const email = cleanString(body.email).toLowerCase();
  const phone = cleanString(body.phone);
  const planId = Number(body.plan_id);
  const rawTrainer = body.trainer_id;
  const trainerId =
    rawTrainer === null || rawTrainer === undefined || rawTrainer === ""
      ? null
      : Number(rawTrainer);
  const startDate = cleanString(body.start_date);
  const endDate = cleanString(body.end_date);
  const status = cleanString(body.status || "Active") as MembershipStatus;

  if (!memberName || memberName.length > 120) {
    errors.push("Member name is required and must be at most 120 characters.");
  }
  if (!EMAIL_REGEX.test(email) || email.length > 150) {
    errors.push("A valid email address is required.");
  }
  if (!PHONE_REGEX.test(phone)) {
    errors.push("Phone number must be 7 to 20 characters using digits, spaces, +, -, or parentheses.");
  }
  if (!Number.isInteger(planId) || planId <= 0) {
    errors.push("A valid subscription plan is required.");
  }
  if (trainerId !== null && (!Number.isInteger(trainerId) || trainerId <= 0)) {
    errors.push("Selected trainer ID must be a positive integer.");
  }
  if (!isValidIsoDate(startDate)) {
    errors.push("Start date must be a valid YYYY-MM-DD date.");
  }
  if (endDate) {
    if (!isValidIsoDate(endDate)) {
      errors.push("End date must be a valid YYYY-MM-DD date.");
    } else if (isValidIsoDate(startDate) && endDate < startDate) {
      errors.push("End date cannot be earlier than start date.");
    }
  }
  if (!MEMBERSHIP_STATUSES.includes(status)) {
    errors.push(`Status must be one of: ${MEMBERSHIP_STATUSES.join(", ")}.`);
  }

  if (errors.length > 0) return { ok: false, errors };
  return {
    ok: true,
    data: {
      member_name: memberName,
      email,
      phone,
      plan_id: planId,
      trainer_id: trainerId,
      start_date: startDate,
      ...(endDate ? { end_date: endDate } : {}),
      status,
    },
  };
}

export interface PaymentInput {
  membership_id: number;
  plan_id: number;
  amount: number;
  payment_date: string;
  payment_method: PaymentMethod;
  status: PaymentStatus;
  reference_no: string;
}

export function validatePaymentInput(body: Record<string, unknown>): Validated<PaymentInput> {
  const errors: string[] = [];
  const membershipId = Number(body.membership_id);
  const planId = Number(body.plan_id);
  const amount = Number(body.amount);
  const paymentDate = cleanString(body.payment_date);
  const paymentMethod = cleanString(body.payment_method || "UPI") as PaymentMethod;
  const status = cleanString(body.status || "Paid") as PaymentStatus;
  const rawRef = cleanString(body.reference_no);
  const referenceNo =
    rawRef ||
    `PAY-${paymentDate.replaceAll("-", "") || "00000000"}-${Math.floor(1000 + Math.random() * 9000)}`;

  if (!Number.isInteger(membershipId) || membershipId <= 0) {
    errors.push("A valid membership is required.");
  }
  if (!Number.isInteger(planId) || planId <= 0) {
    errors.push("A valid subscription plan is required.");
  }
  if (!Number.isFinite(amount) || amount <= 0 || amount > 1000000) {
    errors.push("Payment amount must be greater than zero.");
  }
  if (!isValidIsoDate(paymentDate)) {
    errors.push("Payment date must be a valid YYYY-MM-DD date.");
  }
  if (!PAYMENT_METHODS.includes(paymentMethod)) {
    errors.push(`Payment method must be one of: ${PAYMENT_METHODS.join(", ")}.`);
  }
  if (!PAYMENT_STATUSES.includes(status)) {
    errors.push(`Payment status must be one of: ${PAYMENT_STATUSES.join(", ")}.`);
  }
  if (referenceNo.length > 80) {
    errors.push("Reference number must be at most 80 characters.");
  }

  if (errors.length > 0) return { ok: false, errors };
  return {
    ok: true,
    data: {
      membership_id: membershipId,
      plan_id: planId,
      amount: Number(amount.toFixed(2)),
      payment_date: paymentDate,
      payment_method: paymentMethod,
      status,
      reference_no: referenceNo,
    },
  };
}
