import { useEffect, useState } from 'react';
import { Search, X } from 'lucide-react';
import type { SecretFilters } from '@/lib/types';

const DATE_RANGES: { value: SecretFilters['dateRange']; label: string }[] = [
  { value: 'all', label: 'All Time' },
  { value: 'today', label: 'Today' },
  { value: 'yesterday', label: 'Yesterday' },
  { value: '7d', label: 'Last 7 Days' },
  { value: '30d', label: 'Last 30 Days' },
  { value: 'custom', label: 'Custom Range' },
];

export default function FilterBar({
  filters,
  onChange,
}: {
  filters: SecretFilters;
  onChange: (f: SecretFilters) => void;
}) {
  const [searchDraft, setSearchDraft] = useState(filters.search);

  useEffect(() => {
    const t = window.setTimeout(() => {
      if (searchDraft !== filters.search) onChange({ ...filters, search: searchDraft });
    }, 300);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchDraft]);

  return (
    <div className="space-y-3">
      <div className="relative">
        <Search size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
        <input
          className="input pl-10 pr-9"
          placeholder="Search full or short SHA-256 hash…"
          value={searchDraft}
          onChange={(e) => setSearchDraft(e.target.value)}
          aria-label="Search by hash"
        />
        {searchDraft && (
          <button
            onClick={() => {
              setSearchDraft('');
              onChange({ ...filters, search: '' });
            }}
            className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-1.5 text-slate-500 hover:text-slate-300"
            aria-label="Clear search"
          >
            <X size={14} />
          </button>
        )}
      </div>
      <div className="flex flex-wrap gap-2">
        <select
          className="input w-auto min-w-[130px] flex-1 sm:flex-none"
          value={filters.status}
          onChange={(e) => onChange({ ...filters, status: e.target.value as SecretFilters['status'] })}
          aria-label="Status filter"
        >
          <option value="all">All Status</option>
          <option value="used">Used</option>
          <option value="unused">Unused</option>
        </select>
        <select
          className="input w-auto min-w-[140px] flex-1 sm:flex-none"
          value={filters.dateRange}
          onChange={(e) => onChange({ ...filters, dateRange: e.target.value as SecretFilters['dateRange'] })}
          aria-label="Date filter"
        >
          {DATE_RANGES.map((r) => (
            <option key={r.value} value={r.value}>{r.label}</option>
          ))}
        </select>
      </div>
      {filters.dateRange === 'custom' && (
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <div className="flex flex-1 items-center gap-2">
            <span className="text-xs font-medium text-slate-400">Start</span>
            <input
              type="date"
              className="input"
              value={filters.startDate ?? ''}
              max={filters.endDate || undefined}
              onChange={(e) => onChange({ ...filters, startDate: e.target.value })}
            />
          </div>
          <div className="flex flex-1 items-center gap-2">
            <span className="text-xs font-medium text-slate-400">End</span>
            <input
              type="date"
              className="input"
              value={filters.endDate ?? ''}
              min={filters.startDate || undefined}
              onChange={(e) => onChange({ ...filters, endDate: e.target.value })}
            />
          </div>
        </div>
      )}
    </div>
  );
}
