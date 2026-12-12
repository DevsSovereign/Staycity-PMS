export type ExportFormat = "csv" | "pdf";

export type ExportMeta = {
  title: string;
  property: string;
  period: string;
  generated: string;
};

let nextReference = 1042;
let checks = 0;

export function createExportReference() {
  const reference = `RPT-0${nextReference}`;
  nextReference += 1;
  return reference;
}

export function checkExport() {
  checks += 1;
  return checks === 1 ? "failed" : "ready";
}

export const definitions = [
  {
    title: "Operating occupancy",
    text: "Revenue-bearing sold and stayed nights ÷ adjusted operating supply nights.",
  },
  {
    title: "Average daily rate (ADR)",
    text: "Eligible actual accommodation stay-night revenue ÷ sold nights.",
  },
  {
    title: "RevPAR",
    text: "Same accommodation stay-night revenue ÷ operating supply nights.",
  },
  {
    title: "Operating supply",
    text: "Registered dated active capacity less genuine unavailable full-night capacity.",
  },
];

type Row = string[];

function collectRows(root: Element | null): Row[] {
  if (!root) return [];
  const text = (node: Element | null) =>
    node?.textContent?.replace(/\s+/g, " ").trim() ?? "";
  const rows: Row[] = [];
  root.querySelectorAll("[data-report-meta]").forEach((node) => {
    rows.push(["Data basis", text(node)]);
  });
  root.querySelectorAll("[data-report-stat]").forEach((node) => {
    rows.push([
      text(node.querySelector("[data-part=label]")),
      text(node.querySelector("[data-part=value]")),
      text(node.querySelector("[data-part=caption]")),
    ]);
  });
  root.querySelectorAll("[data-report-row]").forEach((node) => {
    const section = text(node.closest("section")?.querySelector("h2") ?? null);
    rows.push([
      `${section ? `${section}: ` : ""}${text(node.querySelector("[data-part=label]"))}`,
      text(node.querySelector("[data-part=value]")),
    ]);
  });
  root.querySelectorAll("table").forEach((table) => {
    rows.push([]);
    rows.push([table.getAttribute("aria-label") ?? "Table"]);
    table.querySelectorAll("tr").forEach((tr) => {
      rows.push(
        Array.from(tr.querySelectorAll("th, td")).map((cell) => text(cell)),
      );
    });
  });
  return rows;
}

function header(meta: ExportMeta): Row[] {
  return [
    ["Report", meta.title],
    ["Property", meta.property],
    ["Period", meta.period],
    ["Generated", meta.generated],
  ];
}

function definitionRows(): Row[] {
  return [
    [],
    ["Definitions"],
    ...definitions.map((item) => [item.title, item.text]),
  ];
}

function toCsv(rows: Row[]) {
  return rows
    .map((row) =>
      row.map((cell) => `"${cell.replaceAll('"', '""')}"`).join(","),
    )
    .join("\r\n");
}

function ascii(value: string) {
  return value
    .replaceAll("₦", "NGN ")
    .replaceAll("–", "-")
    .replaceAll("—", "-")
    .replaceAll("→", "->")
    .replaceAll("÷", "/")
    .replaceAll("·", "-")
    .replaceAll("×", "x")
    .replace(/[^\x20-\x7e]/g, "");
}

function wrap(line: string, width = 92) {
  if (line.length <= width) return [line];
  const words = line.split(" ");
  const lines: string[] = [];
  let current = "";
  words.forEach((word) => {
    if ((current + " " + word).trim().length > width) {
      lines.push(current);
      current = word;
    } else current = (current + " " + word).trim();
  });
  if (current) lines.push(current);
  return lines;
}

function toPdf(rows: Row[]) {
  const lines = rows.flatMap((row) =>
    wrap(ascii(row.filter(Boolean).join("   "))),
  );
  const perPage = 52;
  const pages: string[][] = [];
  for (let index = 0; index < lines.length; index += perPage) {
    pages.push(lines.slice(index, index + perPage));
  }
  const objects: string[] = [];
  const pageIds = pages.map((_, index) => 4 + index * 2);
  objects[1] = "<< /Type /Catalog /Pages 2 0 R >>";
  objects[2] = `<< /Type /Pages /Kids [${pageIds.map((id) => `${id} 0 R`).join(" ")}] /Count ${pages.length} >>`;
  objects[3] = "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>";
  pages.forEach((page, index) => {
    const id = pageIds[index];
    const stream = [
      "BT",
      "/F1 10 Tf",
      "14 TL",
      "50 800 Td",
      ...page.map(
        (line) =>
          `(${line.replaceAll("\\", "\\\\").replaceAll("(", "\\(").replaceAll(")", "\\)")}) Tj T*`,
      ),
      "ET",
    ].join("\n");
    objects[id] =
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 3 0 R >> >> /Contents ${id + 1} 0 R >>`;
    objects[id + 1] =
      `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`;
  });
  let body = "%PDF-1.4\n";
  const offsets: number[] = [];
  for (let id = 1; id < objects.length; id += 1) {
    offsets[id] = body.length;
    body += `${id} 0 obj\n${objects[id]}\nendobj\n`;
  }
  const xref = body.length;
  body += `xref\n0 ${objects.length}\n0000000000 65535 f \n`;
  for (let id = 1; id < objects.length; id += 1) {
    body += `${String(offsets[id]).padStart(10, "0")} 00000 n \n`;
  }
  body += `trailer\n<< /Size ${objects.length} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`;
  return body;
}

export function downloadReport(format: ExportFormat, meta: ExportMeta) {
  const rows = [
    ...header(meta),
    [],
    ...collectRows(document.querySelector("[data-report-root]")),
    ...definitionRows(),
  ];
  const content = format === "csv" ? toCsv(rows) : toPdf(rows);
  const blob = new Blob([format === "csv" ? `﻿${content}` : content], {
    type: format === "csv" ? "text/csv;charset=utf-8" : "application/pdf",
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  const slug = `${meta.title}-${meta.period}`
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  link.href = url;
  link.download = `${slug}.${format}`;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
