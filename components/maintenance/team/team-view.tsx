"use client";

import { useState } from "react";
import {
  CircleAlert,
  CircleCheck,
  Info,
  MoreHorizontal,
  Plus,
  Search,
  Users,
  Wrench,
  X,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Menu, menuItemClasses } from "@/components/ui/menu";
import { SelectMenu } from "@/components/ui/select-menu";
import {
  isOpenIssue,
  type MaintenanceIssue,
  type Technician,
} from "@/lib/data/maintenance-issues";
import { formatPhone } from "@/lib/data/reservation-details";
import { useIssues } from "@/lib/maintenance/issue-store";
import { toast } from "@/lib/toast/toast-store";
import { cn } from "@/lib/utils/cn";
import { focusRing } from "../maintenance-parts";
import { TechnicianAvatar, TechnicianStatusPill } from "./team-parts";
import {
  DeactivateTechnicianModal,
  ReactivateTechnicianModal,
  TechnicianFormModal,
  UnableToDeactivateModal,
  emptyTechnicianDraft,
  technicianDraftOf,
  type TechnicianDraft,
} from "./technician-modals";

type ModalState =
  | { kind: "add" }
  | { kind: "edit" | "deactivate" | "reactivate" | "unable"; id: string }
  | null;

const columns = [
  "Technician",
  "Specialty",
  "Phone number",
  "Open issues",
  "Status",
  "Action",
];

const statusOptions = [
  { value: "all", label: "All statuses" },
  { value: "active", label: "Active" },
  { value: "inactive", label: "Inactive" },
];

const primaryButton = cn(
  "inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-brand-500 px-5 text-[13px] font-semibold whitespace-nowrap text-white transition-colors hover:bg-brand-600",
  focusRing,
);

const cell = "h-14 px-3 whitespace-nowrap first:pl-4";

function Stat({
  label,
  value,
  icon: Icon,
  tone,
}: {
  label: string;
  value: number;
  icon: LucideIcon;
  tone: string;
}) {
  return (
    <div className="flex items-start gap-3 p-4">
      <span
        className={cn(
          "flex size-10 shrink-0 items-center justify-center rounded-full",
          tone,
        )}
      >
        <Icon className="size-5" strokeWidth={1.75} aria-hidden="true" />
      </span>
      <div className="min-w-0">
        <dt className="text-[13px] text-ink">{label}</dt>
        <dd className="mt-1 text-2xl leading-none font-bold text-ink">
          {value}
        </dd>
      </div>
    </div>
  );
}

type TeamViewProps = {
  propertyId: string;
  technicians: Technician[];
  issues: MaintenanceIssue[];
};

export function TeamView({
  propertyId,
  technicians: initialTechnicians,
  issues: initialIssues,
}: TeamViewProps) {
  const issues = useIssues(propertyId, initialIssues);
  const router = useRouter();
  const [technicians, setTechnicians] = useState(initialTechnicians);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [modal, setModal] = useState<ModalState>(null);

  const issuesHref = `/properties/${propertyId}/maintenance/issues`;
  const openIssues = issues.filter(isOpenIssue);
  const openFor = (id: string) =>
    openIssues.filter((issue) => issue.technician === id).length;
  const known = new Set(technicians.map((item) => item.value));
  const assigned = openIssues.filter(
    (issue) => issue.technician && known.has(issue.technician),
  ).length;

  const term = search.trim().toLowerCase();
  const visible = technicians.filter(
    (item) =>
      (status === "all" || item.status === status) &&
      (!term ||
        item.label.toLowerCase().includes(term) ||
        item.specialty.toLowerCase().includes(term)),
  );

  const selected =
    modal && modal.kind !== "add"
      ? technicians.find((item) => item.value === modal.id)
      : undefined;
  const selectedIndex = selected ? technicians.indexOf(selected) : 0;
  const closeModal = () => setModal(null);

  const patchTechnician = (id: string, patch: Partial<Technician>) =>
    setTechnicians((current) =>
      current.map((item) => (item.value === id ? { ...item, ...patch } : item)),
    );

  const addTechnician = (draft: TechnicianDraft) => {
    setTechnicians((current) => [
      ...current,
      {
        ...draft,
        value: `tech-${Date.now()}`,
        short: draft.label.split(" ")[0],
        status: "active",
      },
    ]);
    closeModal();
    toast({
      title: "Technician added",
      description: `${draft.label} can now be assigned maintenance issues.`,
    });
  };

  const saveTechnician = (id: string, draft: TechnicianDraft) => {
    patchTechnician(id, { ...draft, short: draft.label.split(" ")[0] });
    closeModal();
    toast({
      title: "Technician updated",
      description: `Changes to ${draft.label} were saved.`,
    });
  };

  const setTechnicianStatus = (
    technician: Technician,
    next: Technician["status"],
  ) => {
    patchTechnician(technician.value, { status: next });
    closeModal();
    toast(
      next === "active"
        ? {
            title: "Technician reactivated",
            description: `${technician.label} is available for new maintenance assignments.`,
          }
        : {
            title: "Technician deactivated",
            description: `${technician.label} is no longer available for new maintenance assignments.`,
          },
    );
  };

  const requestDeactivate = (technician: Technician) =>
    setModal({
      kind: openFor(technician.value) ? "unable" : "deactivate",
      id: technician.value,
    });

  const addButton = (
    <button
      type="button"
      onClick={() => setModal({ kind: "add" })}
      className={primaryButton}
    >
      <Plus className="size-4" />
      Add technician
    </button>
  );

  return (
    <>
      <nav aria-label="Breadcrumb" className="text-[13px]">
        <ol className="flex items-center gap-1.5">
          <li>
            <Link
              href={`/properties/${propertyId}/maintenance`}
              className={cn(
                "rounded font-semibold text-brand-600 hover:text-brand-700",
                focusRing,
              )}
            >
              Maintenance
            </Link>
          </li>
          <li aria-hidden="true" className="text-ink-placeholder">
            /
          </li>
          <li aria-current="page" className="text-ink-muted">
            Maintenance team
          </li>
        </ol>
      </nav>

      <header className="mt-3 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-heading font-bold text-ink">Maintenance team</h1>
          <p className="mt-1 text-sm text-ink-muted">
            Manage technicians and track their outstanding maintenance
            assignments.
          </p>
        </div>
        {technicians.length ? addButton : null}
      </header>

      <dl className="mt-6 grid grid-cols-2 divide-line rounded-xl border border-line bg-surface max-xl:[&>*:nth-child(-n+2)]:border-b max-xl:[&>*:nth-child(-n+2)]:border-line xl:grid-cols-4 xl:divide-x [&>*:nth-child(odd)]:max-xl:border-r [&>*:nth-child(odd)]:max-xl:border-line">
        <Stat
          label="Total technicians"
          value={technicians.length}
          icon={Users}
          tone="bg-brand-50 text-brand-500"
        />
        <Stat
          label="Active technicians"
          value={technicians.filter((item) => item.status === "active").length}
          icon={CircleCheck}
          tone="bg-success-50 text-success"
        />
        <Stat
          label="Assigned open issues"
          value={assigned}
          icon={Wrench}
          tone="bg-brand-50 text-brand-500"
        />
        <Stat
          label="Unassigned open issues"
          value={openIssues.length - assigned}
          icon={CircleAlert}
          tone="bg-[#fef6e7] text-[#dd900d]"
        />
      </dl>

      <section
        aria-label="Your technicians"
        className="mt-4 rounded-xl border border-line bg-surface p-4 sm:p-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-xl font-bold text-ink">Your technicians</h2>
          {technicians.length ? (
            <div className="flex w-full flex-wrap items-center gap-3 sm:w-auto">
              <label className="flex h-10 min-w-0 flex-1 items-center gap-2 rounded-lg border border-line bg-surface px-3 transition-colors focus-within:border-brand-500 sm:w-[240px] sm:flex-none">
                <Search
                  className="size-4 shrink-0 text-ink-muted"
                  strokeWidth={1.75}
                />
                <input
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search by name or specialty"
                  aria-label="Search technicians"
                  className="w-full bg-transparent text-[13px] text-ink outline-none placeholder:text-ink-placeholder [&::-webkit-search-cancel-button]:hidden"
                />
                {search ? (
                  <button
                    type="button"
                    aria-label="Clear search"
                    onClick={() => setSearch("")}
                    className={cn(
                      "flex size-6 shrink-0 items-center justify-center rounded text-ink-muted hover:text-ink",
                      focusRing,
                    )}
                  >
                    <X className="size-4" />
                  </button>
                ) : null}
              </label>
              <div className="w-[140px]">
                <SelectMenu
                  label="Status"
                  value={status}
                  onChange={setStatus}
                  options={statusOptions}
                  className="[&>button]:h-10"
                />
              </div>
            </div>
          ) : null}
        </div>

        {technicians.length ? (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-[13px]">
              <thead className="bg-brand-50/70">
                <tr>
                  {columns.map((column) => (
                    <th
                      key={column}
                      scope="col"
                      className="h-10 px-3 text-xs font-semibold whitespace-nowrap text-ink first:rounded-l-lg first:pl-4 last:rounded-r-lg last:text-right"
                    >
                      {column}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-line border-b border-line">
                {visible.length ? (
                  visible.map((technician) => {
                    const index = technicians.indexOf(technician);
                    const open = openFor(technician.value);
                    const phone = formatPhone(
                      technician.countryCode,
                      technician.phone,
                    );
                    return (
                      <tr key={technician.value}>
                        <td className={cell}>
                          <span className="flex items-center gap-3">
                            <TechnicianAvatar
                              name={technician.label}
                              index={index}
                            />
                            <span className="font-bold text-ink">
                              {technician.label}
                            </span>
                          </span>
                        </td>
                        <td className={cn(cell, "text-ink")}>
                          {technician.specialty || "—"}
                        </td>
                        <td className={cn(cell, "text-ink")}>{phone || "—"}</td>
                        <td className={cell}>
                          {open ? (
                            <Link
                              href={`${issuesHref}?technician=${technician.value}&status=open`}
                              className={cn(
                                "rounded font-semibold text-brand-600 underline underline-offset-2 hover:text-brand-700",
                                focusRing,
                              )}
                            >
                              {open} {open === 1 ? "issue" : "issues"}
                            </Link>
                          ) : (
                            <span className="text-ink-muted">0 issues</span>
                          )}
                        </td>
                        <td className={cell}>
                          <TechnicianStatusPill status={technician.status} />
                        </td>
                        <td className={cn(cell, "text-right")}>
                          <Menu
                            floating
                            align="end"
                            className="inline-block"
                            triggerLabel={`Actions for ${technician.label}`}
                            triggerClassName={cn(
                              "flex size-8 items-center justify-center rounded-md text-ink transition-colors hover:bg-canvas",
                              focusRing,
                            )}
                            trigger={<MoreHorizontal className="size-5" />}
                          >
                            {(close) => (
                              <>
                                <button
                                  type="button"
                                  role="menuitem"
                                  onClick={() => {
                                    close();
                                    setModal({
                                      kind: "edit",
                                      id: technician.value,
                                    });
                                  }}
                                  className={cn(menuItemClasses, "text-[13px]")}
                                >
                                  Edit technician
                                </button>
                                {technician.status === "active" ? (
                                  <button
                                    type="button"
                                    role="menuitem"
                                    onClick={() => {
                                      close();
                                      requestDeactivate(technician);
                                    }}
                                    className={cn(
                                      menuItemClasses,
                                      "text-[13px] text-danger",
                                    )}
                                  >
                                    Deactivate technician
                                  </button>
                                ) : (
                                  <button
                                    type="button"
                                    role="menuitem"
                                    onClick={() => {
                                      close();
                                      setModal({
                                        kind: "reactivate",
                                        id: technician.value,
                                      });
                                    }}
                                    className={cn(
                                      menuItemClasses,
                                      "text-[13px]",
                                    )}
                                  >
                                    Reactivate technician
                                  </button>
                                )}
                              </>
                            )}
                          </Menu>
                        </td>
                      </tr>
                    );
                  })
                ) : (
                  <tr>
                    <td colSpan={columns.length}>
                      <div className="flex flex-col items-center px-4 py-10 text-center">
                        <p className="text-sm font-bold text-ink">
                          No technicians found
                        </p>
                        <p className="mt-1 text-[13px] text-ink-muted">
                          Try a different search or status.
                        </p>
                        <button
                          type="button"
                          onClick={() => {
                            setSearch("");
                            setStatus("all");
                          }}
                          className={cn(
                            "mt-3 rounded text-[13px] font-semibold text-brand-600 hover:text-brand-700",
                            focusRing,
                          )}
                        >
                          Clear search and status
                        </button>
                      </div>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="flex flex-col items-center border-b border-line px-4 py-12 text-center">
            <span className="flex size-16 items-center justify-center rounded-full bg-brand-50 text-brand-500">
              <Users className="size-7" strokeWidth={1.5} aria-hidden="true" />
            </span>
            <p className="mt-5 text-xl font-bold text-ink">
              No technicians added yet
            </p>
            <p className="mt-1.5 text-sm text-ink-muted">
              Add your technicians to assign maintenance issues and track their
              workload.
            </p>
            <div className="mt-5">{addButton}</div>
          </div>
        )}

        <p className="mt-4 flex items-center gap-2 text-xs text-ink-muted">
          <Info className="size-4 shrink-0" strokeWidth={1.75} />
          Technicians can be assigned issues without a PMS account.
        </p>
      </section>

      {modal?.kind === "add" ? (
        <TechnicianFormModal
          mode="add"
          initial={emptyTechnicianDraft}
          onClose={closeModal}
          onSave={addTechnician}
        />
      ) : null}
      {modal?.kind === "edit" && selected ? (
        <TechnicianFormModal
          mode="edit"
          initial={technicianDraftOf(selected)}
          onClose={closeModal}
          onSave={(draft) => saveTechnician(selected.value, draft)}
        />
      ) : null}
      {modal?.kind === "deactivate" && selected ? (
        <DeactivateTechnicianModal
          technician={selected}
          index={selectedIndex}
          onClose={closeModal}
          onConfirm={() => setTechnicianStatus(selected, "inactive")}
        />
      ) : null}
      {modal?.kind === "reactivate" && selected ? (
        <ReactivateTechnicianModal
          technician={selected}
          index={selectedIndex}
          onClose={closeModal}
          onConfirm={() => setTechnicianStatus(selected, "active")}
        />
      ) : null}
      {modal?.kind === "unable" && selected ? (
        <UnableToDeactivateModal
          technician={selected}
          index={selectedIndex}
          openIssues={openFor(selected.value)}
          onClose={closeModal}
          onViewIssues={() =>
            router.push(
              `${issuesHref}?technician=${selected.value}&status=open`,
            )
          }
        />
      ) : null}
    </>
  );
}
