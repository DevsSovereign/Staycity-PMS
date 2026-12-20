export type Pagination = {
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
};

export type Paginated<T> = {
  items: T[];
  pagination: Pagination;
};

export type PageQuery = {
  page?: number;
  pageSize?: number;
};

export type DateKey = string;

export type Timestamp = string;

export type Undocumented = Record<string, unknown>;

export type Operation = { operationReference?: string };

export type DateRange = { from?: DateKey; to?: DateKey };

export type Replayable<T> = T & {
  operationReference?: string;
  replayed?: boolean;
};

export type SectionState =
  "VERIFIED" | "PARTIAL" | "UNAVAILABLE" | "NOT_PERMITTED";

export type OperationStatus = {
  status: "SUCCEEDED" | "FAILED" | "IN_FLIGHT";
  operationType: string;
  result: unknown;
  failure: { code: string; message: string } | null;
  createdAt: Timestamp;
  settledAt: Timestamp | null;
};
