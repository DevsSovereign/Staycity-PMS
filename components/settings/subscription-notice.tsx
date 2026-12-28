"use client";

import { useQuery } from "@tanstack/react-query";
import { useWorkspace } from "@/components/workspace/workspace-provider";
import { humanize } from "@/lib/api/labels";
import { settingsApi, settingsKeys } from "@/lib/api/settings";
import { dayLabel } from "@/lib/settings/format";
import { Notice } from "./settings-parts";

function Bullets({ title, items }: { title: string; items: string[] }) {
  if (!items.length) return null;
  return (
    <span className="mt-1.5 block">
      <span className="block font-semibold">{title}</span>
      {items.map((item) => (
        <span key={item} className="block">
          · {item}
        </span>
      ))}
    </span>
  );
}

export function SubscriptionNotice({ className }: { className?: string }) {
  const { propertyId } = useWorkspace();
  const query = useQuery({
    queryKey: settingsKeys.subscription(propertyId),
    queryFn: () => settingsApi.subscription(propertyId),
  });
  const notice = query.data;

  if (query.isError) {
    return (
      <Notice tone="warning" title="Subscription status" className={className}>
        {query.error.message}
      </Notice>
    );
  }
  if (!notice) return null;

  if (!notice.available) {
    return (
      <Notice tone="warning" title="Subscription status" className={className}>
        {notice.message}
      </Notice>
    );
  }

  if (!notice.billingDetailsVisible) {
    if (!notice.restricted) return null;
    return (
      <Notice tone="warning" title="Subscription status" className={className}>
        {notice.message}
        <Bullets title="Paused" items={notice.blocked} />
        <Bullets title="Still available" items={notice.stillAvailable} />
      </Notice>
    );
  }

  if (!notice.restricted && notice.state === "ACTIVE") return null;

  return (
    <Notice
      tone={notice.restricted ? "warning" : "info"}
      title={`Subscription: ${humanize(notice.state)}`}
      className={className}
    >
      {notice.reason ? <span className="block">{notice.reason}</span> : null}
      {notice.nextAction ? (
        <span className="block">{notice.nextAction}</span>
      ) : null}
      {notice.graceEndsAt ? (
        <span className="block">
          Grace period ends {dayLabel(notice.graceEndsAt)}
        </span>
      ) : null}
      {notice.invoiceReference ? (
        <span className="block">Invoice {notice.invoiceReference}</span>
      ) : null}
      <Bullets title="Paused" items={notice.blocked} />
      <Bullets title="Still available" items={notice.stillAvailable} />
      {notice.note ? (
        <span className="mt-1.5 block text-ink-muted">{notice.note}</span>
      ) : null}
    </Notice>
  );
}
