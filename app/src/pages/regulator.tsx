/**
 * pages/regulator.tsx — Regulator Panel (Org1)
 */
'use client';
import { useState, useEffect, useCallback } from 'react';
import Head from 'next/head';
import Link from 'next/link';

// ───────── Types ─────────

interface Dataset {
  datasetID: string;
  name: string;
  category: string;
  price: number;
  ownerName: string;
  owner: string;
  fileHash: string;
  fileType: string;
  description: string;
  createdAt: string;
  updatedAt: string;
  status: string;
  rejectReason?: string;
  approvedBy?: string;
  approvedAt?: string;
  fileSize?: number;
}

interface Order {
  orderID: string;
  buyer: string;
  buyerName: string;
  datasetID: string;
  price: number;
  currency: string;
  paymentStatus: string;
  paymentRef: string;
  accessGranted: boolean;
  createdAt: string;
}

interface HistoryRecord {
  txID: string;
  timestamp: string;
  isDelete: boolean;
  value: Record<string, unknown>;
}

const ROLE = 'regulator';

function fmt(iso: string) {
  if (!iso) return '-';
  return new Date(iso).toLocaleString('vi-VN', { dateStyle: 'medium', timeStyle: 'short' });
}

function fmtVND(n: number) {
  return (n ?? 0).toLocaleString('vi-VN') + ' ₫';
}

function StatusBadge({ status }: { status: string }) {
  const styles: Record<string, { dot: string; badge: string; label: string }> = {
    AVAILABLE:        { dot: 'bg-emerald-500', badge: 'bg-emerald-50 text-emerald-700', label: 'Available' },
    PENDING_APPROVAL: { dot: 'bg-amber-400',   badge: 'bg-amber-50 text-amber-700',    label: 'Pending' },
    REJECTED:         { dot: 'bg-rose-500',    badge: 'bg-rose-50 text-rose-600',      label: 'Rejected' },
    PAID:             { dot: 'bg-indigo-500',  badge: 'bg-indigo-50 text-indigo-700',  label: 'Paid' },
  };
  const s = styles[status] || { dot: 'bg-slate-400', badge: 'bg-slate-100 text-slate-600', label: status };
  return (
    <span className={`inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-full ${s.badge}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${s.dot}`} />
      {s.label}
    </span>
  );
}

// ───────── Sidebar ─────────

function Sidebar({ activeTab, setTab }: { activeTab: Tab; setTab: (t: Tab) => void }) {
  const tabs = [
    { id: 'pending' as Tab,       label: 'Chờ duyệt',        icon: 'M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z' },
    { id: 'all-datasets' as Tab,  label: 'Tất cả Dữ liệu',   icon: 'M3 10h18M3 6h18M3 14h18M3 18h18' },
    { id: 'all-orders' as Tab,    label: 'Giao dịch',         icon: 'M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2' },
    { id: 'audit' as Tab,         label: 'Audit Trail',       icon: 'M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z' },
  ];

  return (
    <aside className="fixed inset-y-0 left-0 w-60 bg-slate-900 flex flex-col z-30">
      <div className="px-5 py-5 border-b border-slate-800">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-violet-600 flex items-center justify-center text-white font-bold text-sm">R</div>
          <div>
            <p className="text-white font-semibold text-sm leading-tight">PPP Marketplace</p>
            <p className="text-slate-400 text-xs">Regulator Panel</p>
          </div>
        </div>
      </div>

      {/* Org Switcher */}
      <div className="px-3 py-3 border-b border-slate-800">
        <p className="text-slate-500 text-xs font-medium uppercase tracking-wider mb-2 px-2">Chọn Org</p>
        <div className="space-y-1">
          <div className="flex items-center gap-2.5 px-3 py-2 rounded-lg bg-violet-600 text-white text-xs">
            <div className="w-6 h-6 rounded-md bg-violet-400 flex items-center justify-center text-white font-bold text-xs flex-shrink-0">R</div>
            <div>
              <p className="font-medium leading-tight">Regulator</p>
              <p className="text-violet-200 text-[10px]">Org1MSP ✓</p>
            </div>
          </div>
          <Link href="/provider" className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-slate-400 hover:bg-slate-800 hover:text-white text-xs transition-colors">
            <div className="w-6 h-6 rounded-md bg-emerald-600 flex items-center justify-center text-white font-bold text-xs flex-shrink-0">P</div>
            <div>
              <p className="font-medium leading-tight">Provider</p>
              <p className="text-slate-500 text-[10px]">Org2MSP</p>
            </div>
          </Link>
          <Link href="/" className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-slate-400 hover:bg-slate-800 hover:text-white text-xs transition-colors">
            <div className="w-6 h-6 rounded-md bg-indigo-600 flex items-center justify-center text-white font-bold text-xs flex-shrink-0">B</div>
            <div>
              <p className="font-medium leading-tight">Buyer</p>
              <p className="text-slate-500 text-[10px]">Org3MSP</p>
            </div>
          </Link>
        </div>
      </div>

      <nav className="px-3 pt-5 flex-1">
        <p className="text-slate-500 text-xs font-medium uppercase tracking-wider mb-2 px-2">Điều hướng</p>
        <ul className="space-y-1">
          {tabs.map(({ id, label, icon }) => (
            <li key={id}>
              <button
                onClick={() => setTab(id)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                  activeTab === id
                    ? 'bg-violet-600 text-white'
                    : 'text-slate-400 hover:bg-slate-800 hover:text-white'
                }`}
              >
                <svg className="w-4 h-4 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d={icon} />
                </svg>
                {label}
              </button>
            </li>
          ))}
        </ul>

        <div className="mt-6 pt-5 border-t border-slate-800">
          <p className="text-slate-500 text-xs font-medium uppercase tracking-wider mb-2 px-2">Khác</p>
          <Link href="/" className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-slate-400 hover:bg-slate-800 hover:text-white text-sm transition-colors">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 7h18M3 12h18M3 17h18" />
            </svg>
            Marketplace
          </Link>
        </div>
      </nav>

      <div className="px-5 py-4 border-t border-slate-800">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-full bg-violet-500 flex items-center justify-center text-white text-xs font-bold">R</div>
          <div>
            <p className="text-slate-200 text-xs font-medium">Regulator</p>
            <p className="text-slate-500 text-xs">Org1MSP</p>
          </div>
        </div>
      </div>
    </aside>
  );
}

// ───────── Main Page ─────────

type Tab = 'pending' | 'all-datasets' | 'all-orders' | 'audit';

export default function RegulatorPage() {
  const [tab, setTab] = useState<Tab>('pending');
  const [msg, setMsg] = useState('');
  const [msgSuccess, setMsgSuccess] = useState(false);

  function notify(text: string, success = true) {
    setMsg(text);
    setMsgSuccess(success);
    setTimeout(() => setMsg(''), 6000);
  }

  const tabs: { id: Tab; label: string }[] = [
    { id: 'pending',      label: 'Chờ duyệt' },
    { id: 'all-datasets', label: 'Tất cả Dữ liệu' },
    { id: 'all-orders',   label: 'Giao dịch' },
    { id: 'audit',        label: 'Audit Trail' },
  ];

  return (
    <>
      <Head><title>Regulator Panel — PPP Marketplace</title></Head>
      <div className="flex min-h-screen bg-slate-50">
        <Sidebar activeTab={tab} setTab={setTab} />

        <main className="ml-60 flex-1 p-8">
          {/* Header */}
          <div className="mb-6">
            <h1 className="text-2xl font-bold text-slate-900">Regulator Panel</h1>
            <p className="text-slate-500 text-sm mt-1">Org1MSP — Cơ quan Giám sát Nhà nước</p>
          </div>

          {/* Tab bar */}
          <div className="flex gap-1 mb-6 bg-white border border-slate-200 rounded-2xl p-1.5 w-fit shadow-sm">
            {tabs.map(({ id, label }) => (
              <button
                key={id}
                onClick={() => setTab(id)}
                className={`px-4 py-2 rounded-xl text-sm font-medium transition-all ${
                  tab === id
                    ? 'bg-slate-900 text-white shadow-sm'
                    : 'text-slate-500 hover:text-slate-700 hover:bg-slate-50'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {/* Toast */}
          {msg && (
            <div className={`mb-6 flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium ${
              msgSuccess ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-rose-50 text-rose-700 border border-rose-200'
            }`}>
              <span className={`w-2 h-2 rounded-full flex-shrink-0 ${msgSuccess ? 'bg-emerald-500' : 'bg-rose-500'}`} />
              {msg}
            </div>
          )}

          {/* Tab content */}
          {tab === 'pending'      && <PendingTab notify={notify} />}
          {tab === 'all-datasets' && <AllDatasetsTab notify={notify} />}
          {tab === 'all-orders'   && <AllOrdersTab />}
          {tab === 'audit'        && <AuditTab />}
        </main>
      </div>
    </>
  );
}

// ═══════════════════════════════════════════
// TAB 1 — Chờ duyệt
// ═══════════════════════════════════════════

function PendingTab({ notify }: { notify: (m: string, s?: boolean) => void }) {
  const [datasets, setDatasets] = useState<Dataset[]>([]);
  const [loading, setLoading] = useState(false);

  const fetchPending = useCallback(async () => {
    setLoading(true);
    const res = await fetch('/api/datasets/pending', { headers: { 'x-role': ROLE } });
    const d = await res.json();
    setDatasets(d.datasets ?? []);
    setLoading(false);
  }, []);

  useEffect(() => { fetchPending(); }, [fetchPending]);

  async function approve(id: string) {
    if (!confirm(`Phê duyệt dataset "${id}"?`)) return;
    const res = await fetch('/api/datasets/approve', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-role': ROLE },
      body: JSON.stringify({ datasetID: id }),
    });
    const d = await res.json();
    d.success ? notify(`Đã phê duyệt ${id}`, true) : notify(d.error, false);
    fetchPending();
  }

  async function reject(id: string) {
    const reason = prompt(`Lý do từ chối "${id}":`, 'Dữ liệu không đủ tiêu chuẩn');
    if (!reason) return;
    const res = await fetch('/api/datasets/reject', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-role': ROLE },
      body: JSON.stringify({ datasetID: id, reason }),
    });
    const d = await res.json();
    d.success ? notify(`Đã từ chối ${id}`, true) : notify(d.error, false);
    fetchPending();
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-5">
        <div>
          <h2 className="font-semibold text-slate-800 flex items-center gap-2">
            Datasets chờ phê duyệt
            {datasets.length > 0 && (
              <span className="bg-amber-100 text-amber-700 text-xs font-bold px-2 py-0.5 rounded-full">{datasets.length}</span>
            )}
          </h2>
          <p className="text-sm text-slate-400 mt-0.5">Xem xét và phê duyệt hoặc từ chối các dataset mới</p>
        </div>
        <button onClick={fetchPending} className="flex items-center gap-1.5 text-sm text-slate-500 hover:text-slate-700">
          <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
          </svg>
          Làm mới
        </button>
      </div>

      {loading && <div className="text-slate-400 text-sm py-10 text-center">Đang tải...</div>}

      {!loading && datasets.length === 0 && (
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm py-16 text-center">
          <div className="w-14 h-14 bg-emerald-50 rounded-2xl flex items-center justify-center mx-auto mb-3">
            <svg className="w-7 h-7 text-emerald-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
          <p className="text-slate-700 font-medium">Không có dataset chờ duyệt</p>
          <p className="text-slate-400 text-sm mt-1">Tất cả dataset đã được xử lý</p>
        </div>
      )}

      <div className="space-y-4">
        {datasets.map((d) => (
          <div key={d.datasetID} className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6">
            <div className="flex items-start justify-between gap-6">
              <div className="flex-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2 mb-2">
                  <code className="text-xs text-slate-400 bg-slate-50 px-2 py-0.5 rounded-lg border border-slate-200 font-mono">{d.datasetID}</code>
                  <span className="text-xs bg-indigo-50 text-indigo-600 px-2.5 py-0.5 rounded-full font-medium">{d.category}</span>
                  <StatusBadge status={d.status} />
                </div>
                <h3 className="font-semibold text-slate-800 text-lg mb-1">{d.name}</h3>
                {d.description && <p className="text-sm text-slate-500 mb-4">{d.description}</p>}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                  {[
                    { label: 'Provider', value: d.ownerName },
                    { label: 'Giá', value: fmtVND(d.price) },
                    { label: 'Định dạng', value: d.fileType?.toUpperCase() },
                    { label: 'Ngày đăng', value: fmt(d.createdAt) },
                  ].map(({ label, value }) => (
                    <div key={label} className="bg-slate-50 rounded-xl p-3">
                      <p className="text-xs text-slate-400 mb-0.5">{label}</p>
                      <p className="text-sm font-medium text-slate-700">{value}</p>
                    </div>
                  ))}
                </div>
                <p className="mt-3 text-xs text-slate-300 font-mono break-all">{d.fileHash}</p>
              </div>
              <div className="flex flex-col gap-2.5 shrink-0">
                <button
                  onClick={() => approve(d.datasetID)}
                  className="bg-emerald-600 hover:bg-emerald-700 text-white text-sm px-6 py-2.5 rounded-xl font-medium transition-colors flex items-center gap-2"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                  Approve
                </button>
                <button
                  onClick={() => reject(d.datasetID)}
                  className="bg-rose-500 hover:bg-rose-600 text-white text-sm px-6 py-2.5 rounded-xl font-medium transition-colors flex items-center gap-2"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                  Reject
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════
// TAB 2 — Tất cả Dữ liệu
// ═══════════════════════════════════════════

function AllDatasetsTab({ notify }: { notify: (m: string, s?: boolean) => void }) {
  const [datasets, setDatasets] = useState<Dataset[]>([]);
  const [loading, setLoading] = useState(false);
  const [ownerFilter, setOwnerFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [selected, setSelected] = useState<Dataset | null>(null);

  void notify;

  const fetchAll = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (ownerFilter) params.set('owner', ownerFilter);
    if (statusFilter) params.set('status', statusFilter);
    const res = await fetch(`/api/audit/all-datasets?${params}`, { headers: { 'x-role': ROLE } });
    const d = await res.json();
    setDatasets(d.datasets ?? []);
    setLoading(false);
  }, [ownerFilter, statusFilter]);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  const owners = Array.from(new Set(datasets.map((d) => d.ownerName))).filter(Boolean);

  return (
    <div className="space-y-5">
      {/* Filters */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-4 flex flex-wrap gap-3 items-end">
        <div>
          <label className="block text-xs text-slate-500 mb-1.5 font-medium">Lọc theo Provider</label>
          <select
            value={ownerFilter}
            onChange={(e) => setOwnerFilter(e.target.value)}
            className="border border-slate-200 rounded-xl px-3.5 py-2 text-sm min-w-[200px] bg-white focus:outline-none focus:ring-2 focus:ring-violet-500"
          >
            <option value="">Tất cả Provider</option>
            {owners.map((o) => <option key={o} value={o}>{o}</option>)}
          </select>
        </div>
        <div>
          <label className="block text-xs text-slate-500 mb-1.5 font-medium">Trạng thái</label>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="border border-slate-200 rounded-xl px-3.5 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-violet-500"
          >
            <option value="">Tất cả</option>
            <option value="AVAILABLE">Available</option>
            <option value="PENDING_APPROVAL">Pending</option>
          </select>
        </div>
        <button onClick={fetchAll} className="bg-violet-600 hover:bg-violet-700 text-white px-4 py-2 rounded-xl text-sm font-medium transition-colors">
          Tìm kiếm
        </button>
        <span className="ml-auto text-sm text-slate-400">
          {loading ? 'Đang tải...' : `${datasets.length} datasets`}
        </span>
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-100">
                <th className="text-left px-6 py-3 text-xs font-medium text-slate-500 uppercase tracking-wider">Dataset</th>
                <th className="text-left px-6 py-3 text-xs font-medium text-slate-500 uppercase tracking-wider">Provider</th>
                <th className="text-left px-6 py-3 text-xs font-medium text-slate-500 uppercase tracking-wider">Danh mục</th>
                <th className="text-right px-6 py-3 text-xs font-medium text-slate-500 uppercase tracking-wider">Giá</th>
                <th className="text-center px-6 py-3 text-xs font-medium text-slate-500 uppercase tracking-wider">Trạng thái</th>
                <th className="text-left px-6 py-3 text-xs font-medium text-slate-500 uppercase tracking-wider">Ngày đăng</th>
                <th className="text-center px-6 py-3 text-xs font-medium text-slate-500 uppercase tracking-wider">Chi tiết</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {datasets.length === 0 && !loading && (
                <tr><td colSpan={7} className="text-center py-12 text-slate-400">Không có dữ liệu</td></tr>
              )}
              {datasets.map((d) => (
                <tr key={d.datasetID} className="hover:bg-slate-50 transition-colors">
                  <td className="px-6 py-4">
                    <div className="font-medium text-slate-800">{d.name}</div>
                    <div className="text-xs text-slate-400 font-mono mt-0.5">{d.datasetID}</div>
                  </td>
                  <td className="px-6 py-4 text-slate-600">{d.ownerName}</td>
                  <td className="px-6 py-4">
                    <span className="text-xs bg-slate-100 text-slate-500 px-2.5 py-1 rounded-full">{d.category}</span>
                  </td>
                  <td className="px-6 py-4 text-right font-semibold text-slate-700">{fmtVND(d.price)}</td>
                  <td className="px-6 py-4 text-center"><StatusBadge status={d.status} /></td>
                  <td className="px-6 py-4 text-slate-400 text-xs">{fmt(d.createdAt)}</td>
                  <td className="px-6 py-4 text-center">
                    <button
                      onClick={() => setSelected(d)}
                      className="text-xs text-violet-600 hover:text-violet-800 font-medium underline underline-offset-2"
                    >
                      Xem
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {selected && <DatasetDetailPanel dataset={selected} onClose={() => setSelected(null)} />}
    </div>
  );
}

function DatasetDetailPanel({ dataset: d, onClose }: { dataset: Dataset; onClose: () => void }) {
  const [history, setHistory] = useState<HistoryRecord[]>([]);
  const [hLoading, setHLoading] = useState(false);

  useEffect(() => {
    setHLoading(true);
    fetch(`/api/audit/history?key=${encodeURIComponent(d.datasetID)}&type=dataset`, { headers: { 'x-role': ROLE } })
      .then((r) => r.json())
      .then((data) => { setHistory(data.history ?? []); setHLoading(false); });
  }, [d.datasetID]);

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-violet-100 p-6">
      <div className="flex items-center justify-between mb-5">
        <h3 className="font-semibold text-slate-800">Chi tiết: <code className="text-violet-600 font-mono">{d.datasetID}</code></h3>
        <button onClick={onClose} className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-slate-100 text-slate-400 hover:text-slate-600 transition-colors text-lg">×</button>
      </div>

      <div className="grid grid-cols-2 gap-4 mb-6">
        {[
          { label: 'Tên', value: d.name },
          { label: 'Trạng thái', value: <StatusBadge status={d.status} /> },
          { label: 'Provider', value: `${d.ownerName} (${d.owner})` },
          { label: 'Giá', value: fmtVND(d.price) },
          { label: 'Định dạng', value: `${d.fileType?.toUpperCase()} · ${d.fileSize?.toLocaleString()} bytes` },
          { label: 'Danh mục', value: d.category },
        ].map(({ label, value }) => (
          <div key={label} className="bg-slate-50 rounded-xl p-3">
            <p className="text-xs text-slate-400 mb-0.5">{label}</p>
            <div className="text-sm font-medium text-slate-700">{value}</div>
          </div>
        ))}
        {d.approvedBy && (
          <div className="col-span-2 bg-slate-50 rounded-xl p-3">
            <p className="text-xs text-slate-400 mb-0.5">Phê duyệt bởi</p>
            <p className="text-sm font-medium text-slate-700">{d.approvedBy} lúc {fmt(d.approvedAt ?? '')}</p>
          </div>
        )}
        {d.rejectReason && (
          <div className="col-span-2 bg-rose-50 rounded-xl p-3">
            <p className="text-xs text-rose-400 mb-0.5">Lý do từ chối</p>
            <p className="text-sm font-medium text-rose-600">{d.rejectReason}</p>
          </div>
        )}
        <div className="col-span-2 bg-slate-50 rounded-xl p-3">
          <p className="text-xs text-slate-400 mb-0.5">File Hash</p>
          <p className="text-xs text-slate-500 font-mono break-all">{d.fileHash}</p>
        </div>
      </div>

      <div>
        <h4 className="text-sm font-semibold text-slate-700 mb-4">Lịch sử thay đổi trên blockchain</h4>
        {hLoading && <p className="text-slate-400 text-sm">Đang truy vấn ledger...</p>}
        {!hLoading && history.length === 0 && <p className="text-slate-400 text-sm">Không có lịch sử</p>}
        <HistoryTimeline records={history} type="dataset" />
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════
// TAB 3 — Giao dịch
// ═══════════════════════════════════════════

function AllOrdersTab() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(false);
  const [datasetFilter, setDatasetFilter] = useState('');
  const [selected, setSelected] = useState<Order | null>(null);

  const fetchOrders = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (datasetFilter) params.set('datasetID', datasetFilter);
    const res = await fetch(`/api/audit/all-orders?${params}`, { headers: { 'x-role': ROLE } });
    const d = await res.json();
    setOrders(d.orders ?? []);
    setLoading(false);
  }, [datasetFilter]);

  useEffect(() => { fetchOrders(); }, [fetchOrders]);

  const datasetIDs = Array.from(new Set(orders.map((o) => o.datasetID))).filter(Boolean);
  const totalRevenue = orders.reduce((sum, o) => sum + (o.price ?? 0), 0);
  const uniqueBuyers = new Set(orders.map((o) => o.buyerName)).size;

  return (
    <div className="space-y-5">
      {/* Stats */}
      <div className="grid grid-cols-3 gap-5">
        {[
          { label: 'Tổng giao dịch', value: String(orders.length), color: 'text-slate-900' },
          { label: 'Buyer duy nhất', value: String(uniqueBuyers), color: 'text-indigo-600' },
          { label: 'Doanh thu (mock)', value: fmtVND(totalRevenue), color: 'text-emerald-600' },
        ].map(({ label, value, color }) => (
          <div key={label} className="bg-white rounded-2xl shadow-sm border border-slate-100 p-5">
            <p className="text-slate-500 text-sm">{label}</p>
            <p className={`text-2xl font-bold mt-1 ${color}`}>{value}</p>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-4 flex flex-wrap gap-3 items-end">
        <div>
          <label className="block text-xs text-slate-500 mb-1.5 font-medium">Lọc theo Dataset</label>
          <select
            value={datasetFilter}
            onChange={(e) => setDatasetFilter(e.target.value)}
            className="border border-slate-200 rounded-xl px-3.5 py-2 text-sm min-w-[200px] bg-white focus:outline-none focus:ring-2 focus:ring-violet-500"
          >
            <option value="">Tất cả Dataset</option>
            {datasetIDs.map((id) => <option key={id} value={id}>{id}</option>)}
          </select>
        </div>
        <button onClick={fetchOrders} className="bg-violet-600 hover:bg-violet-700 text-white px-4 py-2 rounded-xl text-sm font-medium transition-colors">
          Tìm kiếm
        </button>
        <span className="ml-auto text-sm text-slate-400">
          {loading ? 'Đang tải...' : `${orders.length} giao dịch`}
        </span>
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-100">
                <th className="text-left px-6 py-3 text-xs font-medium text-slate-500 uppercase tracking-wider">Order ID</th>
                <th className="text-left px-6 py-3 text-xs font-medium text-slate-500 uppercase tracking-wider">Buyer</th>
                <th className="text-left px-6 py-3 text-xs font-medium text-slate-500 uppercase tracking-wider">Dataset</th>
                <th className="text-right px-6 py-3 text-xs font-medium text-slate-500 uppercase tracking-wider">Giá</th>
                <th className="text-center px-6 py-3 text-xs font-medium text-slate-500 uppercase tracking-wider">Thanh toán</th>
                <th className="text-left px-6 py-3 text-xs font-medium text-slate-500 uppercase tracking-wider">Thời gian</th>
                <th className="text-center px-6 py-3 text-xs font-medium text-slate-500 uppercase tracking-wider">Audit</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {orders.length === 0 && !loading && (
                <tr><td colSpan={7} className="text-center py-12 text-slate-400">Không có giao dịch</td></tr>
              )}
              {orders.map((o) => (
                <tr key={o.orderID} className="hover:bg-slate-50 transition-colors">
                  <td className="px-6 py-4 font-mono text-xs text-slate-400">{o.orderID}</td>
                  <td className="px-6 py-4">
                    <div className="font-medium text-slate-800">{o.buyerName}</div>
                    <div className="text-xs text-slate-400">{o.buyer}</div>
                  </td>
                  <td className="px-6 py-4 font-mono text-xs text-indigo-600">{o.datasetID}</td>
                  <td className="px-6 py-4 text-right font-semibold text-slate-700">{fmtVND(o.price)}</td>
                  <td className="px-6 py-4 text-center"><StatusBadge status={o.paymentStatus} /></td>
                  <td className="px-6 py-4 text-slate-400 text-xs">{fmt(o.createdAt)}</td>
                  <td className="px-6 py-4 text-center">
                    <button onClick={() => setSelected(o)} className="text-xs text-violet-600 hover:text-violet-800 font-medium underline underline-offset-2">
                      Trail
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {selected && <OrderDetailPanel order={selected} onClose={() => setSelected(null)} />}
    </div>
  );
}

function OrderDetailPanel({ order: o, onClose }: { order: Order; onClose: () => void }) {
  const [history, setHistory] = useState<HistoryRecord[]>([]);
  const [hLoading, setHLoading] = useState(false);

  useEffect(() => {
    setHLoading(true);
    fetch(`/api/audit/history?key=${encodeURIComponent(o.orderID)}&type=order`, { headers: { 'x-role': ROLE } })
      .then((r) => r.json())
      .then((data) => { setHistory(data.history ?? []); setHLoading(false); });
  }, [o.orderID]);

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-violet-100 p-6">
      <div className="flex items-center justify-between mb-5">
        <h3 className="font-semibold text-slate-800">Chi tiết Order: <code className="text-violet-600 font-mono">{o.orderID}</code></h3>
        <button onClick={onClose} className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-slate-100 text-slate-400 hover:text-slate-600 transition-colors text-lg">×</button>
      </div>

      <div className="grid grid-cols-2 gap-4 mb-6">
        {[
          { label: 'Buyer', value: o.buyerName },
          { label: 'MSP', value: o.buyer },
          { label: 'Dataset', value: o.datasetID },
          { label: 'Giá', value: fmtVND(o.price) },
          { label: 'Thanh toán', value: <StatusBadge status={o.paymentStatus} /> },
          { label: 'Thời gian', value: fmt(o.createdAt) },
        ].map(({ label, value }) => (
          <div key={label} className="bg-slate-50 rounded-xl p-3">
            <p className="text-xs text-slate-400 mb-0.5">{label}</p>
            <div className="text-sm font-medium text-slate-700">{value}</div>
          </div>
        ))}
        <div className="col-span-2 bg-slate-50 rounded-xl p-3">
          <p className="text-xs text-slate-400 mb-0.5">Payment Ref</p>
          <p className="text-xs text-slate-500 font-mono break-all">{o.paymentRef}</p>
        </div>
      </div>

      <div>
        <h4 className="text-sm font-semibold text-slate-700 mb-4">Audit trail trên blockchain</h4>
        {hLoading && <p className="text-slate-400 text-sm">Đang truy vấn ledger...</p>}
        {!hLoading && history.length === 0 && <p className="text-slate-400 text-sm">Không có lịch sử</p>}
        <HistoryTimeline records={history} type="order" />
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════
// TAB 4 — Audit Trail
// ═══════════════════════════════════════════

function AuditTab() {
  const [queryID, setQueryID] = useState('');
  const [queryType, setQueryType] = useState<'dataset' | 'order'>('dataset');
  const [history, setHistory] = useState<HistoryRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [resolvedKey, setResolvedKey] = useState('');
  const [searched, setSearched] = useState(false);

  async function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    if (!queryID.trim()) return;
    setLoading(true);
    setSearched(true);
    const res = await fetch(
      `/api/audit/history?key=${encodeURIComponent(queryID.trim())}&type=${queryType}`,
      { headers: { 'x-role': ROLE } }
    );
    const data = await res.json();
    setHistory(data.history ?? []);
    setResolvedKey(data.key ?? '');
    setLoading(false);
  }

  return (
    <div className="space-y-5">
      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6">
        <h2 className="font-semibold text-slate-800 mb-1">Tra cứu lịch sử blockchain</h2>
        <p className="text-sm text-slate-500 mb-5">Xem toàn bộ các thay đổi trạng thái của một Dataset hoặc Order — được lưu bất biến trên ledger.</p>

        <form onSubmit={handleSearch} className="flex gap-3 flex-wrap">
          <div>
            <label className="block text-xs text-slate-500 mb-1.5 font-medium">Loại đối tượng</label>
            <select
              value={queryType}
              onChange={(e) => setQueryType(e.target.value as 'dataset' | 'order')}
              className="border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-violet-500"
            >
              <option value="dataset">Dataset</option>
              <option value="order">Order</option>
            </select>
          </div>
          <div className="flex-1 min-w-[200px]">
            <label className="block text-xs text-slate-500 mb-1.5 font-medium">
              ID ({queryType === 'dataset' ? 'ví dụ: DS-DEMO-001' : 'ví dụ: ORD-DEMO-001'})
            </label>
            <input
              className="w-full border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-violet-500 placeholder-slate-300"
              value={queryID}
              onChange={(e) => setQueryID(e.target.value)}
              placeholder={queryType === 'dataset' ? 'DS-DEMO-001' : 'ORD-DEMO-001'}
              required
            />
          </div>
          <div className="self-end">
            <button
              type="submit"
              className="bg-violet-600 hover:bg-violet-700 text-white px-6 py-2.5 rounded-xl text-sm font-medium transition-colors"
            >
              Tra cứu
            </button>
          </div>
        </form>

        {resolvedKey && (
          <p className="mt-4 text-xs text-slate-400">
            Ledger key:{' '}
            <code className="font-mono bg-slate-50 px-2 py-0.5 rounded-lg border border-slate-200 text-slate-600">{resolvedKey}</code>
          </p>
        )}
      </div>

      {loading && (
        <div className="bg-white rounded-2xl shadow-sm border border-slate-100 py-12 text-center text-slate-400">
          Đang truy vấn blockchain...
        </div>
      )}

      {!loading && searched && (
        <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6">
          <div className="flex items-center justify-between mb-5">
            <h3 className="font-semibold text-slate-700">
              Lịch sử:{' '}
              <code className="text-violet-600 font-mono">{resolvedKey}</code>
            </h3>
            <span className="text-sm text-slate-400 bg-slate-100 px-3 py-1 rounded-full">{history.length} bản ghi</span>
          </div>
          {history.length === 0 ? (
            <p className="text-slate-400 text-sm py-4">Không tìm thấy lịch sử cho key này</p>
          ) : (
            <HistoryTimeline records={history} type={queryType} showFull />
          )}
        </div>
      )}
    </div>
  );
}

// ═══════════════════════════════════════════
// Shared — HistoryTimeline
// ═══════════════════════════════════════════

type TimelineType = 'dataset' | 'order';

function HistoryTimeline({
  records,
  type,
  showFull = false,
}: {
  records: HistoryRecord[];
  type: TimelineType;
  showFull?: boolean;
}) {
  if (records.length === 0) return null;

  function getLabel(rec: HistoryRecord): string {
    if (rec.isDelete) return 'Đã xóa';
    const val = rec.value as Record<string, unknown>;
    if (type === 'dataset') {
      const s = String(val.status ?? '');
      return ({
        PENDING_APPROVAL: 'Đăng tải — chờ phê duyệt',
        AVAILABLE:        'Phê duyệt — AVAILABLE',
        REJECTED:         'Từ chối — REJECTED',
      } as Record<string, string>)[s] ?? s;
    }
    const ps = String(val.paymentStatus ?? '');
    return ps === 'PAID' ? 'Thanh toán thành công — PAID' : ps;
  }

  function getDotColor(rec: HistoryRecord): string {
    if (rec.isDelete) return 'bg-rose-400';
    const val = rec.value as Record<string, unknown>;
    const s = String(val.status ?? val.paymentStatus ?? '');
    return ({
      AVAILABLE: 'bg-emerald-500',
      REJECTED:  'bg-rose-500',
      PAID:      'bg-indigo-500',
    } as Record<string, string>)[s] ?? 'bg-amber-400';
  }

  return (
    <div className="relative pl-6">
      <div className="absolute left-2 top-2 bottom-2 w-px bg-slate-200" />
      <div className="space-y-3">
        {records.map((rec, idx) => {
          const val = rec.value as Record<string, unknown>;
          return (
            <div key={idx} className="relative">
              <div className={`absolute -left-4 top-3 w-2.5 h-2.5 rounded-full border-2 border-white shadow-sm ${getDotColor(rec)}`} />
              <div className="bg-slate-50 rounded-xl px-4 py-3 border border-slate-100">
                <div className="flex items-center justify-between mb-1 flex-wrap gap-2">
                  <span className="font-medium text-sm text-slate-800">{getLabel(rec)}</span>
                  <span className="text-xs text-slate-400">{new Date(rec.timestamp).toLocaleString('vi-VN')}</span>
                </div>
                <div className="text-xs text-slate-400 font-mono">
                  TxID: {rec.txID.slice(0, 16)}&hellip;{rec.txID.slice(-8)}
                </div>
                {showFull && (
                  <details className="mt-2">
                    <summary className="text-xs text-violet-600 cursor-pointer select-none hover:underline">
                      Xem payload JSON
                    </summary>
                    <pre className="mt-2 text-xs text-slate-500 bg-white rounded-lg p-3 overflow-x-auto border border-slate-100">
                      {JSON.stringify(val, null, 2)}
                    </pre>
                  </details>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
