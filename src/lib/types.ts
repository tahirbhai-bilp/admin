export type Role = 'master' | 'admin';

export interface AdminProfile {
  uid: string;
  email: string;
  role: Role;
  active: boolean;
  createdAt?: { seconds: number; nanoseconds: number } | null;
}

export interface SecretRecord {
  id: string;
  used: boolean;
  createdAt: { seconds: number; nanoseconds: number } | null;
  usedAt: { seconds: number; nanoseconds: number } | null;
  createdByUid?: string;
  batchId?: string;
}

export interface SecretFilters {
  status: 'all' | 'used' | 'unused';
  dateRange: 'all' | 'today' | 'yesterday' | '7d' | '30d' | 'custom';
  startDate?: string;
  endDate?: string;
  search: string;
}

export interface Stats {
  total: number;
  used: number;
  unused: number;
}

export interface AdminWithStats extends AdminProfile {
  stats: Stats | null;
}

export interface GeneratedCode {
  code: string;
  hash: string;
  saved: boolean;
  error?: string;
}

export interface BulkProgress {
  total: number;
  saved: number;
  failed: number;
  phase: 'hashing' | 'writing' | 'done';
}

export type Page =
  | 'overview'
  | 'generate'
  | 'bulk'
  | 'secrets'
  | 'admins'
  | 'dashboards'
  | 'settings';
