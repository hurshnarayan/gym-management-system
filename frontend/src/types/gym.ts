export type NavSection =
  | "overview"
  | "memberships"
  | "trainers"
  | "plans"
  | "payments"
  | "settings";

export type UserRole = "admin" | "trainer";

export interface AuthUser {
  id: number;
  full_name: string;
  email: string;
  role: UserRole;
  trainer_id: number | null;
}

export interface DemoCredentials {
  admin: { email: string; password: string };
  trainer: { email: string; password: string };
}

export interface AppConfig {
  devMode: boolean;
  autoSyncMs: number;
  demoCredentials: DemoCredentials | null;
}

export type TrainerStatus = "Active" | "On Leave";
export type MembershipStatus = "Active" | "Expired" | "Paused";
export type PaymentMethod = "UPI" | "Card" | "Cash" | "Net Banking";
export type PaymentStatus = "Paid" | "Pending" | "Failed";

export interface SubscriptionPlan {
  id: number;
  name: string;
  duration_months: number;
  price: number;
  description: string;
  is_active: number | boolean;
  member_count?: number;
  created_at?: string;
}

export interface Trainer {
  id: number;
  full_name: string;
  specialty: string;
  phone: string;
  email: string;
  status: TrainerStatus;
  assigned_members?: number;
  created_at?: string;
}

export interface Membership {
  id: number;
  member_name: string;
  email: string;
  phone: string;
  plan_id: number;
  trainer_id: number | null;
  start_date: string;
  end_date: string;
  status: MembershipStatus;
  plan_name?: string;
  plan_price?: number;
  duration_months?: number;
  trainer_name?: string | null;
  created_at?: string;
}

export interface Payment {
  id: number;
  membership_id: number;
  plan_id: number;
  amount: number;
  payment_date: string;
  payment_method: PaymentMethod;
  status: PaymentStatus;
  reference_no: string;
  member_name?: string;
  plan_name?: string;
  created_at?: string;
}

export interface OverviewData {
  summary: {
    total_members: number;
    active_members: number;
    active_trainers: number;
    active_plans: number;
    total_revenue: number;
    pending_revenue: number;
  };
  recent_payments: Payment[];
  plan_breakdown: Array<{
    id: number;
    name: string;
    price: number;
    member_count: number;
  }>;
}
