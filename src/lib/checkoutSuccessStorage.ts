import type { CreateOrderRequest, OrderMutationResult } from "@/types";

const receiptPrefix = "hawkeri:checkout-success:";
const pendingKey = "hawkeri_pending_checkout";
type PendingCheckout = { account?: string; intent: string; payload: CreateOrderRequest };
let pending: PendingCheckout | null | undefined;
let latestReceipt: OrderMutationResult | null = null;

function readPendingCheckout() {
  if (pending === undefined) {
    pending = window.history.state?.[pendingKey] ?? null;
    if (!pending) {
      try { pending = JSON.parse(window.sessionStorage.getItem(pendingKey) ?? "null"); }
      catch { /* The storage area can be unavailable. */ }
    }
  }
  return pending;
}

export function recoverCheckout(account: string) {
  const previous = readPendingCheckout();
  return previous?.account === account && previous.payload?.idempotency_key ? previous.payload : null;
}

export function prepareCheckout(account: string, intent: string, request: CreateOrderRequest): CreateOrderRequest {
  const previous = readPendingCheckout();
  // Existing tabs may contain a legacy record with no account field. Only an
  // exact match to the user's submitted intent may reuse it.
  if ((previous?.account === undefined || previous.account === account) &&
      previous?.intent === intent && previous.payload?.idempotency_key) request = previous.payload;
  pending = { account, intent, payload: request };
  try {
    const serialized = JSON.stringify(pending);
    window.sessionStorage.setItem(pendingKey, serialized);
    if (window.sessionStorage.getItem(pendingKey) !== serialized) throw new Error("Checkout storage unavailable");
  } catch {
    // History state survives a reload of this checkout when storage is full.
    try {
      window.history.replaceState({ ...window.history.state, [pendingKey]: pending }, "");
    } catch { /* The active checkout still retains the exact request in memory. */ }
  }
  return request;
}

export function clearPendingCheckout() {
  pending = null;
  try { window.sessionStorage.removeItem(pendingKey); } catch {
    try { window.sessionStorage.setItem(pendingKey, "null"); } catch { /* unavailable */ }
  }
  if (window.history.state?.[pendingKey]) {
    const next = { ...window.history.state };
    delete next[pendingKey];
    try { window.history.replaceState(next, ""); } catch { /* unavailable */ }
  }
}

export function saveCheckoutSuccess(result: OrderMutationResult) {
  if (typeof window === "undefined" || !result.data) return;
  latestReceipt = result;
  try {
    window.sessionStorage.setItem(receiptPrefix + result.data.order_number, JSON.stringify(result));
  } catch { /* The receipt is still available through client navigation. */ }
}

export function loadCheckoutSuccess(orderNumber: string): OrderMutationResult | null {
  if (typeof window === "undefined") return null;
  if (latestReceipt?.data?.order_number === orderNumber) return latestReceipt;
  try {
    const parsed = JSON.parse(window.sessionStorage.getItem(receiptPrefix + orderNumber) ?? "null");
    return parsed?.data?.order_number === orderNumber ? parsed : null;
  } catch {
    return null;
  }
}
