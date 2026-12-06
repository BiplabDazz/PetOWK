import { apiFetch, isApiConfigured } from "@/lib/api";
import { INTEGRATIONS } from "@/lib/siteConfig";

export type AdminAction =
  | { type: "send_reset"; email: string }
  | { type: "ban_user"; userId: string }
  | { type: "delete_user"; userId: string }
  | { type: "set_plan"; userId: string; plan: string };

export type AdminUserRow = {
  id: string;
  email: string;
  status: string;
  last_active: string | null;
  plan?: string | null;
};

export type AdminMetrics = {
  total_users: number;
  weekly_chats: number;
  diet_plans: number;
  new_signups: number;
};

export type AdminActivityPoint = {
  date: string;
  total_chats: number;
  active_users: number;
};

export type AdminSubscription = {
  id: string;
  email: string;
  plan_name: string;
  interval: string;
  status: string;
  amount: number;
  currency: string;
  gstin?: string | null;
  current_period_end?: string | null;
};

export type AdminPayment = {
  id: string;
  email?: string | null;
  plan_name?: string | null;
  interval?: string | null;
  amount: number;
  currency: string;
  status: string;
  paid_at?: string | null;
};

export type AdminInvoice = {
  id: string;
  email: string;
  plan_name?: string | null;
  interval?: string | null;
  amount: number;
  tax_amount: number;
  currency: string;
  status: string;
  invoice_number?: string | null;
  invoice_url?: string | null;
};

export type AdminAccessRequest = {
  id: string;
  user_id: string;
  email: string;
  status: string;
  requested_at: string;
  reviewed_at: string | null;
  reviewed_by: string | null;
};

export type ContactMessage = {
  id: string;
  name: string;
  email: string;
  organization: string | null;
  message: string;
  status: string;
  created_at: string;
};

const adminFetch = async <T>(path: string, init?: RequestInit): Promise<T> => {
  if (!isApiConfigured) {
    throw new Error("Admin API not configured");
  }
  return apiFetch<T>(path, init);
};

export const invokeAdminAction = async (action: AdminAction) =>
  adminFetch<{ ok: boolean; token?: string; delivery?: string; expires_in_hours?: number; plan?: string }>(
    "/admin/actions",
    {
      method: "POST",
      body: JSON.stringify(action),
    },
  );

export const fetchAdminUsers = async (): Promise<AdminUserRow[]> => {
  if (!isApiConfigured) return [];
  try {
    return await adminFetch<AdminUserRow[]>("/admin/users");
  } catch (error) {
    console.warn("[admin] users unavailable", error);
    return [];
  }
};

export const fetchAdminMetrics = async (): Promise<AdminMetrics | null> => {
  if (!isApiConfigured) return null;
  try {
    return await adminFetch<AdminMetrics>("/admin/metrics");
  } catch (error) {
    console.warn("[admin] metrics unavailable", error);
    return null;
  }
};

export const fetchAdminActivity = async (): Promise<AdminActivityPoint[]> => {
  if (!isApiConfigured) return [];
  try {
    return await adminFetch<AdminActivityPoint[]>("/admin/activity");
  } catch (error) {
    console.warn("[admin] activity unavailable", error);
    return [];
  }
};

export const fetchAdminSubscriptions = async (): Promise<AdminSubscription[]> => {
  if (!isApiConfigured || !INTEGRATIONS.billing) return [];
  try {
    return await adminFetch<AdminSubscription[]>("/admin/billing/subscriptions");
  } catch (error) {
    console.warn("[admin] subscriptions unavailable", error);
    return [];
  }
};

export const fetchAdminPayments = async (): Promise<AdminPayment[]> => {
  if (!isApiConfigured || !INTEGRATIONS.billing) return [];
  try {
    return await adminFetch<AdminPayment[]>("/admin/billing/payments");
  } catch (error) {
    console.warn("[admin] payments unavailable", error);
    return [];
  }
};

export const fetchAdminInvoices = async (): Promise<AdminInvoice[]> => {
  if (!isApiConfigured || !INTEGRATIONS.billing) return [];
  try {
    return await adminFetch<AdminInvoice[]>("/admin/billing/invoices");
  } catch (error) {
    console.warn("[admin] invoices unavailable", error);
    return [];
  }
};

export const createAdminInvoice = async (payload: {
  email: string;
  amount: number;
  currency: string;
  tax_amount?: number;
  status?: string;
  invoice_number?: string;
  invoice_url?: string;
  plan_name?: string;
  interval?: string;
}): Promise<AdminInvoice> => {
  if (!isApiConfigured || !INTEGRATIONS.billing) {
    throw new Error("Billing endpoints are not enabled in this open-source release.");
  }
  return adminFetch<AdminInvoice>("/admin/billing/invoices", {
    method: "POST",
    body: JSON.stringify(payload),
  });
};

export const updateAdminInvoice = async (
  id: string,
  payload: {
    amount?: number;
    currency?: string;
    tax_amount?: number;
    status?: string;
    invoice_number?: string;
    invoice_url?: string;
    plan_name?: string;
    interval?: string;
  },
): Promise<Partial<AdminInvoice>> => {
  if (!isApiConfigured || !INTEGRATIONS.billing) {
    throw new Error("Billing endpoints are not enabled in this open-source release.");
  }
  return adminFetch<Partial<AdminInvoice>>(`/admin/billing/invoices/${id}`, {
    method: "PUT",
    body: JSON.stringify(payload),
  });
};

export const deleteAdminInvoice = async (id: string) => {
  if (!isApiConfigured || !INTEGRATIONS.billing) {
    throw new Error("Billing endpoints are not enabled in this open-source release.");
  }
  return adminFetch(`/admin/billing/invoices/${id}`, {
    method: "DELETE",
  });
};

export const cancelAdminSubscription = async (id: string) => {
  if (!isApiConfigured || !INTEGRATIONS.billing) {
    throw new Error("Billing endpoints are not enabled in this open-source release.");
  }
  return adminFetch(`/admin/billing/subscriptions/${id}/cancel`, {
    method: "POST",
  });
};

export const requestAdminAccess = async () => {
  if (!isApiConfigured || !INTEGRATIONS.adminAccessRequests) {
    throw new Error("Admin access request endpoint is not enabled in this open-source release.");
  }
  return adminFetch<{ status: string }>("/admin/request-access", {
    method: "POST",
  });
};

export const fetchAdminAccessRequests = async (): Promise<AdminAccessRequest[]> => {
  if (!isApiConfigured || !INTEGRATIONS.adminAccessRequests) return [];
  try {
    return await adminFetch<AdminAccessRequest[]>("/admin/access-requests");
  } catch (error) {
    console.warn("[admin] access requests unavailable", error);
    return [];
  }
};

export const approveAdminRequest = async (requestId: string) => {
  if (!isApiConfigured || !INTEGRATIONS.adminAccessRequests) {
    throw new Error("Admin access request endpoint is not enabled.");
  }
  return adminFetch(`/admin/access-requests/${requestId}/approve`, { method: "POST" });
};

export const rejectAdminRequest = async (requestId: string) => {
  if (!isApiConfigured || !INTEGRATIONS.adminAccessRequests) {
    throw new Error("Admin access request endpoint is not enabled.");
  }
  return adminFetch(`/admin/access-requests/${requestId}/reject`, { method: "POST" });
};

export const fetchAdminContactMessages = async (status?: string): Promise<ContactMessage[]> => {
  if (!isApiConfigured || !INTEGRATIONS.contact) return [];
  const query = status && status !== "all" ? `?status=${encodeURIComponent(status)}` : "";
  try {
    return await adminFetch<ContactMessage[]>(`/admin/contact-messages${query}`);
  } catch (error) {
    console.warn("[admin] contact messages unavailable", error);
    return [];
  }
};

export const updateAdminContactMessage = async (id: string, status: string) => {
  if (!isApiConfigured || !INTEGRATIONS.contact) {
    throw new Error("Contact inbox endpoint is not enabled in this open-source release.");
  }
  return adminFetch<ContactMessage>(`/admin/contact-messages/${id}`, {
    method: "PATCH",
    body: JSON.stringify({ status }),
  });
};
