import {
  CreditBalanceResponse,
  CreditHistoryResponse,
  CreditRequestItem,
  CreditTransactionItem,
} from "@/types/credits";
import { PlanConfigMap } from "@/lib/config/plans";
import { apiFetch } from "./client";

export async function getCredits(): Promise<CreditBalanceResponse> {
  const res = await apiFetch("/api/credits", {
    method: "GET",
    headers: {
      "Content-Type": "application/json",
    },
    cache: "no-store",
  });

  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(errorData.error?.message || "Failed to load credits");
  }

  const json = await res.json();
  return json.data || json;
}

export async function getCreditHistory(
  page: number = 1,
  limit: number = 20
): Promise<CreditHistoryResponse> {
  const res = await apiFetch(`/api/credits/history?page=${page}&limit=${limit}`, {
    method: "GET",
    headers: {
      "Content-Type": "application/json",
    },
    cache: "no-store",
  });

  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(errorData.error?.message || "Failed to load credit history");
  }

  const json = await res.json();
  return json.data || json;
}

export async function submitCreditRequest(
  requestedCredits: number,
  reason: string
): Promise<{ success: boolean; message: string; data?: any }> {
  const res = await apiFetch("/api/credits/requests", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ requestedCredits, reason }),
  });

  const json = await res.json();
  if (!res.ok || !json.success) {
    throw new Error(json.error?.message || "Failed to submit credit request");
  }

  return json;
}

export async function getMyCreditRequests(): Promise<CreditRequestItem[]> {
  const res = await apiFetch("/api/credits/requests", {
    method: "GET",
    headers: {
      "Content-Type": "application/json",
    },
    cache: "no-store",
  });

  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(errorData.error?.message || "Failed to load credit requests");
  }

  const json = await res.json();
  return json.data?.requests || json.requests || [];
}

export async function getPlans(): Promise<{ plans: PlanConfigMap }> {
  const res = await apiFetch("/api/credits/plans", {
    method: "GET",
    headers: {
      "Content-Type": "application/json",
    },
  });

  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(errorData.error?.message || "Failed to load plans");
  }

  const json = await res.json();
  return json.data || json;
}

// ---------------- Admin API Helpers ----------------

export async function getAdminOverview() {
  const res = await apiFetch("/api/admin/overview", {
    method: "GET",
    cache: "no-store",
  });

  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(errorData.error?.message || "Failed to load admin overview");
  }

  const json = await res.json();
  return json.data;
}

export async function getAdminUsers(params: {
  search?: string;
  role?: string;
  creditFilter?: string;
  page?: number;
  limit?: number;
} = {}) {
  const query = new URLSearchParams();
  if (params.search) query.set("search", params.search);
  if (params.role) query.set("role", params.role);
  if (params.creditFilter) query.set("creditFilter", params.creditFilter);
  if (params.page) query.set("page", String(params.page));
  if (params.limit) query.set("limit", String(params.limit));

  const res = await apiFetch(`/api/admin/users?${query.toString()}`, {
    method: "GET",
    cache: "no-store",
  });

  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(errorData.error?.message || "Failed to load users");
  }

  const json = await res.json();
  return json.data;
}

export async function getAdminUserDetails(userId: string) {
  const res = await apiFetch(`/api/admin/users/${userId}`, {
    method: "GET",
    cache: "no-store",
  });

  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(errorData.error?.message || "Failed to load user details");
  }

  const json = await res.json();
  return json.data;
}

export async function adminGrantCreditsApi(
  userId: string,
  amount: number,
  reason: string
) {
  const res = await apiFetch(`/api/admin/users/${userId}/credits`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ amount, reason }),
  });

  const json = await res.json();
  if (!res.ok || !json.success) {
    throw new Error(json.error?.message || "Failed to grant credits");
  }

  return json;
}

export async function getAdminCreditRequests(params: {
  status?: string;
  page?: number;
  limit?: number;
} = {}) {
  const query = new URLSearchParams();
  if (params.status) query.set("status", params.status);
  if (params.page) query.set("page", String(params.page));
  if (params.limit) query.set("limit", String(params.limit));

  const res = await apiFetch(`/api/admin/credits/requests?${query.toString()}`, {
    method: "GET",
    cache: "no-store",
  });

  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(errorData.error?.message || "Failed to load credit requests");
  }

  const json = await res.json();
  return json.data;
}

export async function approveCreditRequestApi(
  requestId: string,
  adminResponse?: string
) {
  const res = await apiFetch(`/api/admin/credits/requests/${requestId}/approve`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ adminResponse }),
  });

  const json = await res.json();
  if (!res.ok || !json.success) {
    throw new Error(json.error?.message || "Failed to approve request");
  }

  return json;
}

export async function rejectCreditRequestApi(
  requestId: string,
  adminResponse?: string
) {
  const res = await apiFetch(`/api/admin/credits/requests/${requestId}/reject`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ adminResponse }),
  });

  const json = await res.json();
  if (!res.ok || !json.success) {
    throw new Error(json.error?.message || "Failed to reject request");
  }

  return json;
}

export async function getAdminTransactions(params: {
  type?: string;
  page?: number;
  limit?: number;
} = {}) {
  const query = new URLSearchParams();
  if (params.type) query.set("type", params.type);
  if (params.page) query.set("page", String(params.page));
  if (params.limit) query.set("limit", String(params.limit));

  const res = await apiFetch(`/api/admin/credits/transactions?${query.toString()}`, {
    method: "GET",
    cache: "no-store",
  });

  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(errorData.error?.message || "Failed to load audit transactions");
  }

  const json = await res.json();
  return json.data;
}
