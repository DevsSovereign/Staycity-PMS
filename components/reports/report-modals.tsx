"use client";

import { useState, useTransition } from "react";
import { Calendar as CalendarIcon } from "lucide-react";
import { Calendar } from "@/components/ui/calendar";
import { Checkbox } from "@/components/ui/checkbox";
import { Menu } from "@/components/ui/menu";
import {
  Modal,
  ModalButton,
  ModalFooter,
  modalLabelClasses,
} from "@/components/ui/modal";
import { SelectMenu } from "@/components/ui/select-menu";
import { getProperty } from "@/lib/data/properties";
import { getApprovedRoomTypes } from "@/lib/data/room-registration";
import {
  checkExport,
  createExportReference,
  definitions,
  downloadReport,
  type ExportFormat,
} from "@/lib/reports/export-file";
import { generatedLabel, getTerms, longDate } from "@/lib/reports/performance";
import { presetLabels, presetRange, rangeError } from "@/lib/reports/periods";
import {
  applyReportFilters,
  type PeriodPreset,
} from "@/lib/reports/report-filters";
import { toast } from "@/lib/toast/toast-store";
import { cn } from "@/lib/utils/cn";
import { startOfMonth, toDateKey } from "@/lib/utils/dates";
import { wait } from "@/lib/utils/wait";
import { focusRing } from "../maintenance/maintenance-parts";
import { Banner, type ReportContext } from "./report-parts";

function DateField({
  label,
  value,
  yesterday,
  today,
  onChange,
}: {
  label: string;
  value: Date;
  yesterday: Date;
  today: Date;
  onChange: (date: Date) => void;
}) {
  const [month, setMonth] = useState(() => startOfMonth(value));
  return (
    <div>
      <span className={modalLabelClasses}>{label}</span>
      <Menu
        floating
        panelRole="dialog"
        triggerLabel={`${label}: ${longDate(value)}`}
        triggerClassName={(open) =>
          cn(
            "flex h-10 w-full items-center justify-between gap-2 rounded-lg border bg-surface px-3 text-left text-[13px] text-ink transition-colors",
            open ? "border-brand-500" : "border-line hover:border-line-strong",
            focusRing,
          )
        }
        panelClassName="z-50 w-[296px] p-4"
        trigger={
          <>
            {longDate(value)}
            <CalendarIcon
              className="size-4 text-ink-muted"
              strokeWidth={1.75}
              aria-hidden="true"
            />
          </>
        }
      >
        {(close) => (
          <Calendar
            month={month}
            onMonthChange={setMonth}
            start={value}
            end={null}
            today={today}
            isDisabled={(day) => day > yesterday}
            onSelect={(day) => {
              onChange(day);
              close();
            }}
          />
        )}
      </Menu>
    </div>
  );
}

export function ReportFiltersModal({
  propertyId,
  context,
  withYesterday,
  withRoomType,
  withCompare,
  onClose,
}: {
  propertyId: string;
  context: ReportContext;
  withYesterday: boolean;
  withRoomType: boolean;
  withCompare: boolean;
  onClose: () => void;
}) {
  const terms = getTerms(propertyId);
  const [preset, setPreset] = useState<PeriodPreset>(
    context.daily && withYesterday
      ? "yesterday"
      : context.preset === "yesterday"
        ? "last-30"
        : context.preset,
  );
  const [start, setStart] = useState(
    context.daily ? context.yesterday : context.start,
  );
  const [end, setEnd] = useState(
    context.daily ? context.yesterday : context.end,
  );
  const [typeId, setTypeId] = useState(context.typeId ?? "all");
  const [compare, setCompare] = useState(context.compare);
  const error = rangeError(start, end, context.yesterday);

  const presets: PeriodPreset[] = [
    ...(withYesterday ? (["yesterday"] as const) : []),
    "last-7",
    "last-30",
    "last-90",
    "this-month",
    "last-month",
    "custom",
  ];

  const choosePreset = (value: PeriodPreset) => {
    setPreset(value);
    if (value === "custom") return;
    const range = presetRange(value, context.yesterday);
    setStart(range.start);
    setEnd(range.end);
  };

  return (
    <Modal
      size="lg"
      onClose={onClose}
      title="Report filters"
      description="Choose a valid property-local date range and relevant filters."
    >
      <div className="border-t border-line pt-5">
        <div className="grid gap-x-5 gap-y-4 sm:grid-cols-2">
          <div>
            <span className={modalLabelClasses}>Period</span>
            <SelectMenu
              floating
              label="Period"
              value={preset}
              options={presets.map((value) => ({
                value,
                label: presetLabels[value],
              }))}
              onChange={(value) => choosePreset(value as PeriodPreset)}
              className="[&>button]:h-10"
              panelClassName="z-50"
            />
          </div>
          {withRoomType ? (
            <div>
              <span className={modalLabelClasses}>{terms.Type}</span>
              <SelectMenu
                floating
                label={terms.Type}
                value={typeId}
                options={[
                  { value: "all", label: `All ${terms.unit} types` },
                  ...getApprovedRoomTypes(propertyId).map((type) => ({
                    value: type.id,
                    label: type.name,
                  })),
                ]}
                onChange={setTypeId}
                className="[&>button]:h-10"
                panelClassName="z-50"
              />
            </div>
          ) : null}
          <DateField
            label="Start date"
            value={start}
            today={context.today}
            yesterday={context.yesterday}
            onChange={(date) => {
              setStart(date);
              setPreset("custom");
            }}
          />
          <DateField
            label="End date"
            value={end}
            today={context.today}
            yesterday={context.yesterday}
            onChange={(date) => {
              setEnd(date);
              setPreset("custom");
            }}
          />
        </div>
        {error ? (
          <p role="alert" className="mt-2 text-xs font-medium text-danger">
            {error}
          </p>
        ) : null}
        {withCompare ? (
          <label className="mt-5 flex w-fit cursor-pointer items-center gap-2.5 text-[13px] text-ink">
            <Checkbox
              checked={compare}
              onChange={(event) => setCompare(event.target.checked)}
            />
            Compare to preceding equivalent period
          </label>
        ) : null}
        <Banner title="Completed reporting dates" className="mt-5 min-h-[92px]">
          Report uses the appropriate date basis for each metric and the
          selected property timezone.
        </Banner>
      </div>
      <ModalFooter className="mt-10">
        <ModalButton tone="secondary" onClick={onClose} className="w-[140px]">
          Cancel
        </ModalButton>
        <ModalButton
          disabled={Boolean(error)}
          onClick={() => {
            applyReportFilters({
              preset,
              start: toDateKey(start),
              end: toDateKey(end),
              typeId: typeId === "all" ? null : typeId,
              compare,
              daily: withYesterday && preset === "yesterday",
            });
            onClose();
          }}
          className="w-[180px]"
        >
          Apply filters
        </ModalButton>
      </ModalFooter>
    </Modal>
  );
}

export function DefinitionsModal({ onClose }: { onClose: () => void }) {
  return (
    <Modal
      size="lg"
      onClose={onClose}
      title="How these metrics are calculated"
      description="Definitions, denominators and dates for the selected report."
    >
      <dl className="border-t border-line">
        {definitions.map((item) => (
          <div key={item.title} className="border-b border-line py-4">
            <dt className="text-sm font-bold text-ink">{item.title}</dt>
            <dd className="mt-1 text-xs text-ink-muted">{item.text}</dd>
          </div>
        ))}
      </dl>
      <p className="border-b border-line py-5 text-xs text-ink-muted">
        Current and future occupancy use separately labelled bases. If a
        numerator or denominator is missing, show N/A.
      </p>
      <ModalFooter className="mt-0 border-t-0">
        <ModalButton onClick={onClose} className="w-[140px]">
          Done
        </ModalButton>
      </ModalFooter>
    </Modal>
  );
}

type ExportStep = "choose" | "preparing" | "ready" | "failed";

const stepTitles: Record<ExportStep, string> = {
  choose: "Export report",
  preparing: "Preparing your report",
  ready: "Report ready",
  failed: "Unable to generate report",
};

const formats: { value: ExportFormat; label: string; text: string }[] = [
  { value: "csv", label: "CSV", text: "Complete filtered report rows" },
  {
    value: "pdf",
    label: "PDF summary",
    text: "Human-readable management report",
  },
];

export function ExportModal({
  propertyId,
  title,
  period,
  generatedAt,
  onClose,
}: {
  propertyId: string;
  title: string;
  period: string;
  generatedAt: Date;
  onClose: () => void;
}) {
  const [step, setStep] = useState<ExportStep>("choose");
  const [format, setFormat] = useState<ExportFormat>("csv");
  const [reference, setReference] = useState("");
  const [pending, startTransition] = useTransition();
  const property = getProperty(propertyId)?.name ?? "Property";
  const formatLabel = format === "csv" ? "CSV" : "PDF";
  const range = period.replace(" - ", " – ");

  const prepare = (nextReference: string) =>
    startTransition(async () => {
      await wait(900);
      setReference(nextReference);
      setStep("preparing");
    });

  const status = {
    choose: "",
    preparing: "Preparing",
    ready: "Ready",
    failed: "Failed",
  }[step];

  return (
    <Modal
      size="lg"
      busy={pending}
      onClose={onClose}
      title={stepTitles[step]}
      description={`Reports · ${property} · ${range}`}
    >
      <div className="border-t border-line pt-5">
        {step === "choose" ? (
          <>
            <fieldset>
              <legend className="text-sm font-bold text-ink">
                Choose file format
              </legend>
              <div className="mt-3 flex flex-col gap-2">
                {formats.map((item) => (
                  <label
                    key={item.value}
                    className={cn(
                      "flex cursor-pointer items-center gap-3 rounded-lg border px-3 py-2.5 transition-colors",
                      format === item.value
                        ? "border-brand-500 bg-brand-50"
                        : "border-line hover:border-line-strong",
                    )}
                  >
                    <input
                      type="radio"
                      name="export-format"
                      value={item.value}
                      checked={format === item.value}
                      onChange={() => setFormat(item.value)}
                      className="size-4 accent-brand-500"
                    />
                    <span>
                      <span className="block text-[13px] font-bold text-ink">
                        {item.label}
                      </span>
                      <span className="block text-xs text-ink-muted">
                        {item.text}
                      </span>
                    </span>
                  </label>
                ))}
              </div>
            </fieldset>
            <p className="mt-4 text-xs text-ink-muted">
              Includes selected filters, source dates, definitions and
              generation time. Only authorised report information is exported.
            </p>
          </>
        ) : (
          <>
            {step === "preparing" ? (
              <Banner title="Still preparing">
                You can check status. No completed file is available yet.
              </Banner>
            ) : step === "ready" ? (
              <Banner
                tone="success"
                title="Verified export successfully generated"
              >
                The file contains the authorised filtered dataset, including all
                rows rather than just this page.
              </Banner>
            ) : (
              <Banner tone="danger" title="Export not available">
                The requested report could not be generated. No partial or
                unauthorised file will be downloaded.
              </Banner>
            )}
            <dl className="mt-5 text-[13px]">
              {[
                ["Export reference", reference],
                ["Format", formatLabel],
                ["Status", status],
              ].map(([label, value]) => (
                <div
                  key={label}
                  className="flex items-center justify-between gap-4 border-b border-line py-3 last:border-b-0"
                >
                  <dt className="text-ink-muted">{label}</dt>
                  <dd className="font-bold text-ink">{value}</dd>
                </div>
              ))}
            </dl>
          </>
        )}
      </div>
      <ModalFooter className="mt-8">
        <ModalButton
          tone="secondary"
          onClick={onClose}
          disabled={pending}
          className="w-[140px]"
        >
          {step === "choose" ? "Cancel" : "Close"}
        </ModalButton>
        {step === "choose" ? (
          <ModalButton
            pending={pending}
            onClick={() => prepare(createExportReference())}
            className="w-[180px]"
          >
            Generate export
          </ModalButton>
        ) : step === "preparing" ? (
          <ModalButton
            pending={pending}
            onClick={() =>
              startTransition(async () => {
                await wait(900);
                setStep(checkExport());
              })
            }
            className="w-[180px]"
          >
            Check status
          </ModalButton>
        ) : step === "ready" ? (
          <ModalButton
            onClick={() => {
              downloadReport(format, {
                title,
                property,
                period: range,
                generated: generatedLabel(generatedAt),
              });
              toast({
                title: "Report downloaded",
                description: `${reference} was saved as a ${formatLabel} file.`,
              });
              onClose();
            }}
            className="w-[180px]"
          >
            Download {formatLabel}
          </ModalButton>
        ) : (
          <ModalButton
            pending={pending}
            onClick={() => prepare(reference)}
            className="w-[180px]"
          >
            Try again
          </ModalButton>
        )}
      </ModalFooter>
    </Modal>
  );
}
