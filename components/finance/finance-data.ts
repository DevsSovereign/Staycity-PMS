"use client";

import { useCallback, useMemo } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useWorkspace } from "@/components/workspace/workspace-provider";
import {
  financeApi,
  financeKeys,
  type AttentionLink,
  type FinancePeriod,
} from "@/lib/api/finance";

export function useFinancePeriod() {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const from = params.get("from") ?? undefined;
  const to = params.get("to") ?? undefined;
  const period = useMemo<FinancePeriod>(() => ({ from, to }), [from, to]);

  const setParams = useCallback(
    (next: Record<string, string | null>) => {
      const search = new URLSearchParams(params.toString());
      for (const [key, value] of Object.entries(next)) {
        if (value) search.set(key, value);
        else search.delete(key);
      }
      const query = search.toString();
      router.replace(query ? `${pathname}?${query}` : pathname, {
        scroll: false,
      });
    },
    [params, pathname, router],
  );

  const setPeriod = useCallback(
    (next: FinancePeriod) =>
      setParams({ from: next.from ?? null, to: next.to ?? null }),
    [setParams],
  );

  return { period, setPeriod, setParams, params };
}

export function usePeriodQuery() {
  const { period } = useFinancePeriod();
  return useMemo(() => {
    const search = new URLSearchParams();
    if (period.from) search.set("from", period.from);
    if (period.to) search.set("to", period.to);
    const query = search.toString();
    return query ? `?${query}` : "";
  }, [period]);
}

export function useFinanceOverview() {
  const { propertyId } = useWorkspace();
  const { period } = useFinancePeriod();
  return useQuery({
    queryKey: financeKeys.overview(propertyId, period),
    queryFn: () => financeApi.overview(propertyId, period),
  });
}

const contextualFinancePermissions: Record<string, string[]> = {
  "payments.record": ["finance.reservation.read", "finance.receipt.record"],
  "payments.defer": ["finance.payment.defer"],
};

export function useFinanceAccess() {
  const overview = useFinanceOverview();
  const workspace = useWorkspace();
  const permissions = useMemo(() => {
    if (overview.data) return new Set(overview.data.permissions);
    return new Set(
      workspace.permissions.flatMap(
        (permission) => contextualFinancePermissions[permission] ?? [],
      ),
    );
  }, [overview.data, workspace.permissions]);
  const can = useCallback(
    (permission: string) => permissions.has(permission),
    [permissions],
  );
  return {
    overview,
    can,
    currency: overview.data?.property.currency ?? "NGN",
  };
}

export function useInvalidateFinance() {
  const { propertyId } = useWorkspace();
  const queryClient = useQueryClient();
  return useCallback(
    () =>
      queryClient.invalidateQueries({ queryKey: financeKeys.all(propertyId) }),
    [propertyId, queryClient],
  );
}

export function formatMoney(
  amount: number | string | null | undefined,
  currency = "NGN",
) {
  if (amount === null || amount === undefined || amount === "") return "—";
  const value = Number(amount);
  if (!Number.isFinite(value)) return "—";
  try {
    return new Intl.NumberFormat("en-NG", {
      style: "currency",
      currency,
      maximumFractionDigits: 0,
    }).format(value);
  } catch {
    return new Intl.NumberFormat("en-NG", {
      style: "currency",
      currency: "NGN",
      maximumFractionDigits: 0,
    }).format(value);
  }
}

export function formatFinanceDate(value: string | null | undefined) {
  if (!value) return "—";
  const date = new Date(value.length === 10 ? `${value}T00:00:00` : value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function formatFinanceDateTime(value: string | null | undefined) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export const sectionRoutes: Record<string, string> = {
  PAYMENTS: "payments",
  BALANCES: "outstanding",
  REFUNDS: "refunds",
  COMMISSION: "commission",
  PAYOUTS: "payouts",
  ISSUES: "issues",
};

const linkParams: Record<string, string> = {
  paymentId: "payment",
  reservationId: "reservation",
  refundId: "refund",
  payoutId: "payout",
  commissionId: "commission",
  issueId: "issue",
};

export function attentionHref(base: string, link: AttentionLink) {
  const route = sectionRoutes[link.module];
  if (!route) return null;
  const search = new URLSearchParams();
  for (const [key, param] of Object.entries(linkParams)) {
    const value = link[key];
    if (typeof value === "string" && value) search.set(param, value);
  }
  const query =
    link.query && typeof link.query === "object" && !Array.isArray(link.query)
      ? (link.query as Record<string, unknown>)
      : {};
  for (const [key, value] of Object.entries(query)) {
    if (typeof value === "string" || typeof value === "number") {
      search.set(key, String(value));
    }
  }
  const qs = search.toString();
  return `${base}/${route}${qs ? `?${qs}` : ""}`;
}

export function pageLabel(
  pagination: { page: number; pageSize: number; total: number },
  count: number,
) {
  if (pagination.total === 0) return "Showing 0 of 0";
  const start = (pagination.page - 1) * pagination.pageSize + 1;
  return `Showing ${start}–${start + count - 1} of ${pagination.total}`;
}
