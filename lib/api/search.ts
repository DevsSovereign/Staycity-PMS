import { request } from "./client";
import type { Timestamp } from "./types";

export type SearchReservation = {
  id: string;
  reference: string;
  leadGuestName: string;
  status: string;
  source: string;
  createdAt: Timestamp;
};

export type SearchGuest = {
  id: string;
  reference: string;
  fullName: string;
  email: string | null;
  phone: string | null;
  identitySource: string;
};

export type SearchRoom = {
  id: string;
  identifier: string;
  floor: string | null;
  condition: string;
  occupancy: string;
  status: string;
  offer: { id: string; name: string };
};

export type SearchIssue = {
  id: string;
  reference: string;
  title: string;
  status: string;
  severity: string;
  createdAt: Timestamp;
};

export type SearchResults = {
  query: string;
  results: {
    reservations?: SearchReservation[];
    guests?: SearchGuest[];
    rooms?: SearchRoom[];
    maintenanceIssues?: SearchIssue[];
  };
  total: number;
  withheld: string[];
};

export const SEARCH_MIN_LENGTH = 2;

export const searchApi = {
  search: (propertyId: string, q: string, limit = 5) =>
    request<SearchResults>("hms/search", { propertyId, query: { q, limit } }),
};

export const searchKeys = {
  query: (propertyId: string, q: string) => ["search", propertyId, q] as const,
};
