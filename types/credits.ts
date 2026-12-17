import { PlanType } from "@/lib/config/plans";

export type CreditTransactionType =
  | "INITIAL_GRANT"
  | "ANALYSIS_DEDUCTION"
  | "REFUND"
  | "ADMIN_GRANT"
  | "ADMIN_ADJUSTMENT"
  | "ALLOCATED"
  | "RESERVED"
  | "CONSUMED"
  | "REFUNDED"
  | "EXPIRED"
  | "ADJUSTED"
  | "PLAN_UPGRADE";

export type CreditReferenceType = "ATS_ANALYSIS" | "PLAN" | "ADMIN" | "CREDIT_REQUEST";

export type CreditRequestStatus = "PENDING" | "APPROVED" | "REJECTED";

export interface UserCreditsState {
  balance: number;
  monthlyLimit: number;
  used: number;
  resetAt?: string | Date | null;
}

export interface CreditBalanceResponse {
  plan: PlanType;
  balance: number;
  used: number;
  limit: number;
  totalGranted?: number;
  totalUsed?: number;
  resetAt: string | null;
  isUnlimited: boolean;
  role: "user" | "admin";
}

export interface CreditTransactionItem {
  id: string;
  userId: string;
  type: CreditTransactionType;
  amount: number;
  balanceBefore: number;
  balanceAfter: number;
  referenceType?: CreditReferenceType;
  referenceId?: string;
  analysisId?: string;
  description: string;
  reason?: string;
  performedBy?: string;
  metadata?: Record<string, unknown>;
  createdAt: string;
}

export interface CreditRequestItem {
  id: string;
  userId: string;
  userName?: string;
  userEmail?: string;
  requestedCredits: number;
  reason: string;
  status: CreditRequestStatus;
  adminResponse?: string;
  reviewedBy?: string;
  reviewedByName?: string;
  reviewedAt?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CreditHistoryResponse {
  transactions: CreditTransactionItem[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    pages: number;
  };
}

export interface ReservationResult {
  success: boolean;
  reservationId?: string;
  isUnlimited?: boolean;
  balanceBefore?: number;
  balanceAfter?: number;
  error?: string;
}
