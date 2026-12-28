"use client";

import { ReceiptText } from "lucide-react";
import { humanize } from "@/lib/api/labels";
import type { SetupRecords, TermsCharge } from "@/lib/api/setup";
import { longStamp } from "@/lib/rooms/format";
import {
  formatMoney,
  isUnitKind,
  offerName,
  useOffers,
  useSetupRecords,
} from "@/lib/rooms/inventory";
import { LoadError } from "../ui/load-error";
import { PageSpinner } from "../ui/page-spinner";
import { BackLink, SuccessBanner } from "./room-parts";

type Terms = NonNullable<SetupRecords["terms"]>;

function chargeValue(charge: TermsCharge, currency: string) {
  return charge.basis === "PERCENTAGE"
    ? `${Number(charge.value)}%`
    : (formatMoney(charge.value, currency) ?? "—");
}

function ChargeTable({
  title,
  charges,
  currency,
}: {
  title: string;
  charges: TermsCharge[];
  currency: string;
}) {
  return (
    <>
      <h2 className="text-lg font-bold text-ink">{title}</h2>
      {charges.length ? (
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[440px] text-left text-[13px]">
            <thead>
              <tr className="bg-canvas text-xs text-ink-muted">
                <th
                  scope="col"
                  className="rounded-l-lg px-3 py-2.5 font-semibold"
                >
                  Charge
                </th>
                <th scope="col" className="px-3 py-2.5 font-semibold">
                  Amount
                </th>
                <th
                  scope="col"
                  className="rounded-r-lg px-3 py-2.5 font-semibold"
                >
                  Applies to
                </th>
              </tr>
            </thead>
            <tbody>
              {charges.map((charge) => (
                <tr key={charge.name} className="border-b border-line">
                  <td className="px-3 py-3.5 font-bold text-ink">
                    {charge.name}
                  </td>
                  <td className="px-3 py-3.5 font-bold text-ink">
                    {chargeValue(charge, currency)}
                  </td>
                  <td className="px-3 py-3.5 text-ink-muted">
                    {humanize(charge.appliesTo)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="mt-2 text-xs text-ink-muted">None recorded.</p>
      )}
    </>
  );
}

function PriceBreakdown({ terms }: { terms: Terms }) {
  const offers = useOffers();
  const example = offers.data?.find(
    (offer) => !isUnitKind(offer.kind) && offer.nightlyRate !== null,
  );
  const rate = example
    ? formatMoney(example.nightlyRate, example.currency)
    : null;

  return (
    <section className="rounded-xl border border-line bg-surface p-4 sm:p-5">
      <div className="flex items-center gap-3">
        <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-600">
          <ReceiptText
            className="size-[18px]"
            strokeWidth={1.75}
            aria-hidden="true"
          />
        </span>
        <h2 className="text-lg font-bold text-ink">Guest price breakdown</h2>
      </div>
      {example && rate ? (
        <>
          <p className="mt-4 border-b border-line pb-3 text-xs text-ink-muted">
            Example · 1 night in a {offerName(example)}
          </p>
          <dl className="mt-1 text-xs">
            <div className="flex items-center justify-between gap-3 px-3 py-3">
              <dt className="text-ink-muted">Room rate</dt>
              <dd className="font-semibold text-ink">{rate}</dd>
            </div>
            {[...terms.fees, ...terms.taxes].map((charge) => (
              <div
                key={charge.name}
                className="flex items-center justify-between gap-3 px-3 py-3"
              >
                <dt className="text-ink-muted">{charge.name}</dt>
                <dd className="font-semibold text-ink">
                  {chargeValue(charge, terms.currency)} ·{" "}
                  {humanize(charge.appliesTo).toLowerCase()}
                </dd>
              </div>
            ))}
          </dl>
          <p className="mt-4 text-[11px] text-ink-muted">
            The final total is calculated when the guest books.
          </p>
        </>
      ) : (
        <div className="mt-4 border-t border-line pt-5 text-xs">
          <p className="text-ink">
            Confirmed charges appear before guests pay.
          </p>
          <p className="mt-3 text-[11px] text-ink-muted">
            Applicable taxes are listed separately.
          </p>
        </div>
      )}
    </section>
  );
}

export function PropertyCharges({ propertyId }: { propertyId: string }) {
  const records = useSetupRecords();
  const setupHref = `/properties/${propertyId}/rooms`;

  if (records.isPending) return <PageSpinner />;
  if (records.error)
    return (
      <LoadError
        error={records.error}
        onRetry={() => records.refetch()}
        retrying={records.isFetching}
      />
    );

  const terms = records.data.terms;

  return (
    <div className="flex flex-1 flex-col px-4 pt-6 pb-10 sm:px-6">
      <BackLink href={setupHref}>Back to setup</BackLink>
      <header className="mt-3">
        <h1 className="text-heading font-bold text-ink">
          Additional Property Charges
        </h1>
        <p className="mt-1 text-sm text-ink-muted">
          The property fees, taxes and deposit guests see before booking.
        </p>
      </header>

      {terms?.confirmedAt ? (
        <SuccessBanner
          title="Property charges confirmed"
          description={`Confirmed · ${longStamp(terms.confirmedAt)}`}
          className="mt-5"
        />
      ) : null}

      {terms ? (
        <div className="mt-5 grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.52fr)]">
          <section className="rounded-xl border border-line bg-surface p-4 sm:p-5">
            <ChargeTable
              title="Property fees"
              charges={terms.fees}
              currency={terms.currency}
            />
            <div className="mt-6 border-t border-line pt-5">
              <ChargeTable
                title="Taxes"
                charges={terms.taxes}
                currency={terms.currency}
              />
            </div>
            <dl className="mt-6 divide-y divide-line border-t border-line text-[13px]">
              <div className="flex items-start justify-between gap-4 py-3">
                <dt className="text-ink-muted">Deposit</dt>
                <dd className="max-w-[60%] text-right font-semibold text-ink">
                  {terms.depositRequired
                    ? (terms.depositPolicy ?? "Required")
                    : "Not required"}
                </dd>
              </div>
              <div className="flex items-start justify-between gap-4 py-3">
                <dt className="text-ink-muted">Cancellation policy</dt>
                <dd className="max-w-[60%] text-right font-semibold text-ink">
                  {terms.cancellationPolicy}
                </dd>
              </div>
            </dl>
          </section>
          <PriceBreakdown terms={terms} />
        </div>
      ) : (
        <section className="mt-5 rounded-xl border border-line bg-surface p-4 sm:p-5">
          <h2 className="text-lg font-bold text-ink">
            No property charges recorded
          </h2>
          <p className="mt-0.5 text-xs text-ink-muted">
            Fees and taxes appear here once the guest terms are confirmed.
          </p>
        </section>
      )}
    </div>
  );
}
