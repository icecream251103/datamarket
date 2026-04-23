/**
 * pages/provider.tsx — Provider Dashboard (Org2)
 */
'use client';
import { useState, useEffect } from 'react';
import Head from 'next/head';
import Link from 'next/link';

interface Dataset {
  datasetID: string;
  name: string;
  category: string;
  price: number;
  status: string;
  createdAt: string;
  fileHash: string;
  rejectReason?: string;
}

interface Order {
  orderID: string;
  buyer: string;
  buyerName: string;
  datasetID: string;
  price: number;
  currency: string;
  paymentStatus: string;
  accessGranted: boolean;
  createdAt: string;
}

const STATUS_STYLES: Record<string, { dot: string; badge: string; label: string }> = {
  PENDING_APPROVAL: { dot: 'bg-amber-400', badge: 'bg-amber-50 text-amber-700', label: 'Chờ duyệt' },
  AVAILABLE:        { dot: 'bg-emerald-500', badge: 'bg-emerald-50 text-emerald-700', label: 'Available' },
  REJECTED:         { dot: 'bg-rose-500', badge: 'bg-rose-50 text-rose-600', label: 'Bị từ chối' },
};

function Sidebar() {
  return (
    <aside className="fixed inset-y-0 left-0 w-60 bg-slate-900 flex flex-col z-30">
      <div className="px-5 py-5 border-b border-slate-800">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-emerald-600 flex items-center justify-center text-white font-bold text-sm">P</div>
          <div>
            <p className="text-white font-semibold text-sm leading-tight">PPP Marketplace</p>
            <p className="text-slate-400 text-xs">Hyperledger Fabric</p>
          </div>
        </div>
      </div>

      {/* Org Switcher */}
      <div className="px-3 py-3 border-b border-slate-800">
        <p className="text-slate-500 text-xs font-medium uppercase tracking-wider mb-2 px-2">Chọn Org</p>
        <div className="space-y-1">
          <Link href="/regulator" className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-slate-400 hover:bg-slate-800 hover:text-white text-xs transition-colors">
            <div className="w-6 h-6 rounded-md bg-violet-600 flex items-center justify-center text-white font-bold text-xs flex-shrink-0">R</div>
            <div>
              <p className="font-medium leading-tight">Regulator</p>
              <p className="text-slate-500 text-[10px]">Org1MSP</p>
            </div>
          </Link>
          <div className="flex items-center gap-2.5 px-3 py-2 rounded-lg bg-emerald-600 text-white text-xs">
            <div className="w-6 h-6 rounded-md bg-emerald-400 flex items-center justify-center text-white font-bold text-xs flex-shrink-0">P</div>
            <div>
              <p className="font-medium leading-tight">Provider</p>
              <p className="text-emerald-200 text-[10px]">Org2MSP ✓</p>
            </div>
          </div>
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
        <p className="text-slate-500 text-xs font-medium uppercase tracking-wider mb-2 px-2">Menu</p>
        <ul className="space-y-1">
          <li>
            <Link href="/" className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-slate-400 hover:bg-slate-800 hover:text-white text-sm transition-colors">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 7h18M3 12h18M3 17h18" />
              </svg>
              Marketplace
            </Link>
          </li>
          <li>
            <Link href="/provider" className="flex items-center gap-3 px-3 py-2.5 rounded-lg bg-emerald-600 text-white text-sm font-medium">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
              </svg>
              Provider Dashboard
            </Link>
          </li>
        </ul>
      </nav>

      <div className="px-5 py-4 border-t border-slate-800">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-full bg-emerald-500 flex items-center justify-center text-white text-xs font-bold">P</div>
          <div>
            <p className="text-slate-200 text-xs font-medium">Provider</p>
            <p className="text-slate-500 text-xs">Org2MSP</p>
          </div>
        </div>
      </div>
    </aside>
  );
}

export default function ProviderPage() {
  const [datasets, setDatasets] = useState<Dataset[]>([]);
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState('');
  const [msgSuccess, setMsgSuccess] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [fileHash, setFileHash] = useState('');
  const [uploading, setUploading] = useState(false);
  const [selectedDataset, setSelectedDataset] = useState<Dataset | null>(null);
  const [form, setForm] = useState({
    datasetID: '', name: '', category: 'credit_score',
    description: '', price: 10000, ownerName: 'VietFinance Ltd',
  });

  useEffect(() => { fetchMyDatasets(); }, []);

  async function fetchMyDatasets() {
    setLoading(true);
    const res = await fetch('/api/datasets/mine', { headers: { 'x-role': 'provider' } });
    const data = await res.json();
    setDatasets(data.datasets || []);
    setLoading(false);
  }

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    if (!f) return;
    setFile(f);
    const buffer = await f.arrayBuffer();
    const hashBuffer = await window.crypto.subtle.digest('SHA-256', buffer);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    const hashHex = hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
    setFileHash(`sha256:${hashHex}`);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!file || !fileHash) { setMsg('Vui lòng chọn file để upload'); setMsgSuccess(false); return; }
    if (!form.datasetID.trim()) { setMsg('Dataset ID là bắt buộc'); setMsgSuccess(false); return; }

    setUploading(true);
    setMsg('Đang upload file lên server...');
    setMsgSuccess(false);

    const formData = new FormData();
    formData.append('file', file);
    const uploadRes = await fetch(`/api/datasets/upload?datasetID=${encodeURIComponent(form.datasetID)}`, {
      method: 'POST',
      headers: { 'x-role': 'provider' },
      body: formData,
    });
    const uploadData = await uploadRes.json();
    if (!uploadRes.ok || !uploadData.filename) {
      setMsg(`Upload file thất bại: ${uploadData.error ?? 'unknown error'}`);
      setMsgSuccess(false);
      setUploading(false);
      setTimeout(() => setMsg(''), 6000);
      return;
    }

    setMsg('File uploaded, đang ghi lên blockchain...');

    const res = await fetch('/api/datasets/create', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-role': 'provider' },
      body: JSON.stringify({
        ...form,
        fileHash,
        fileType: file.name.split('.').pop()?.toLowerCase() || 'csv',
        fileSize: file.size,
        offchainPath: uploadData.filename,
      }),
    });
    const data = await res.json();
    setUploading(false);
    if (data.success) {
      setMsgSuccess(true);
      setMsg(`Dataset "${form.datasetID}" đã đăng — trạng thái: PENDING_APPROVAL`);
      setForm({ datasetID: '', name: '', category: 'credit_score', description: '', price: 10000, ownerName: 'VietFinance Ltd' });
      setFile(null); setFileHash('');
      fetchMyDatasets();
    } else {
      setMsgSuccess(false);
      setMsg(`Lỗi: ${data.error}`);
    }
    setTimeout(() => setMsg(''), 8000);
  }

  const counts = {
    total: datasets.length,
    pending: datasets.filter((d) => d.status === 'PENDING_APPROVAL').length,
    available: datasets.filter((d) => d.status === 'AVAILABLE').length,
  };

  return (
    <>
      <Head><title>Provider Dashboard — PPP Marketplace</title></Head>
      <div className="flex min-h-screen bg-slate-50">
        <Sidebar />

        <main className="ml-60 flex-1 p-8">
          {/* Header */}
          <div className="mb-8">
            <h1 className="text-2xl font-bold text-slate-900">Provider Dashboard</h1>
            <p className="text-slate-500 text-sm mt-1">Quản lý và đăng tải dataset lên blockchain</p>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-3 gap-5 mb-8">
            {[
              { label: 'Tổng dataset', value: counts.total, color: 'text-slate-900' },
              { label: 'Chờ phê duyệt', value: counts.pending, color: 'text-amber-600' },
              { label: 'Đang bán', value: counts.available, color: 'text-emerald-600' },
            ].map(({ label, value, color }) => (
              <div key={label} className="bg-white rounded-2xl p-5 shadow-sm border border-slate-100">
                <p className="text-slate-500 text-sm">{label}</p>
                <p className={`text-3xl font-bold mt-1 ${color}`}>{value}</p>
              </div>
            ))}
          </div>

          {/* Toast */}
          {msg && (
            <div className={`mb-6 flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium ${
              msgSuccess
                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                : uploading
                  ? 'bg-blue-50 text-blue-700 border border-blue-200'
                  : 'bg-rose-50 text-rose-700 border border-rose-200'
            }`}>
              <span className={`w-2 h-2 rounded-full flex-shrink-0 ${msgSuccess ? 'bg-emerald-500' : uploading ? 'bg-blue-500' : 'bg-rose-500'}`} />
              {msg}
            </div>
          )}

          {/* Upload form */}
          <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6 mb-6">
            <h2 className="font-semibold text-slate-800 mb-5 flex items-center gap-2">
              <span className="w-7 h-7 rounded-lg bg-emerald-100 flex items-center justify-center">
                <svg className="w-4 h-4 text-emerald-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                </svg>
              </span>
              Đăng Dataset Mới
            </h2>
            <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">Dataset ID <span className="text-rose-500">*</span></label>
                <input
                  className="w-full border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent transition placeholder-slate-300"
                  placeholder="FIN001"
                  value={form.datasetID}
                  onChange={(e) => setForm({ ...form, datasetID: e.target.value })}
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">Tên Dataset <span className="text-rose-500">*</span></label>
                <input
                  className="w-full border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent transition placeholder-slate-300"
                  placeholder="Dữ liệu điểm tín dụng Q1-2026"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">Danh mục <span className="text-rose-500">*</span></label>
                <select
                  className="w-full border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent transition bg-white"
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value })}
                >
                  <option value="credit_score">Credit Score</option>
                  <option value="transaction">Transaction</option>
                  <option value="risk">Risk</option>
                  <option value="other">Other</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">Giá (VND) <span className="text-rose-500">*</span></label>
                <input
                  type="number"
                  className="w-full border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent transition"
                  value={form.price}
                  onChange={(e) => setForm({ ...form, price: parseInt(e.target.value) })}
                  required min={1}
                />
              </div>
              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-slate-700 mb-1.5">Mô tả</label>
                <textarea
                  className="w-full border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent transition resize-none placeholder-slate-300"
                  rows={2}
                  placeholder="Mô tả nội dung và phạm vi của dataset..."
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                />
              </div>
              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-slate-700 mb-1.5">Upload File <span className="text-rose-500">*</span></label>
                <div className={`relative border-2 border-dashed rounded-xl p-6 text-center transition-colors ${
                  file ? 'border-emerald-300 bg-emerald-50' : 'border-slate-200 hover:border-slate-300'
                }`}>
                  <input
                    type="file"
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                    onChange={handleFileChange}
                    accept=".csv,.json,.xlsx"
                  />
                  {file ? (
                    <div>
                      <p className="text-sm font-medium text-emerald-700">{file.name}</p>
                      <p className="text-xs text-emerald-500 mt-0.5">{(file.size / 1024 / 1024).toFixed(2)} MB</p>
                    </div>
                  ) : (
                    <div>
                      <svg className="w-8 h-8 text-slate-300 mx-auto mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                      </svg>
                      <p className="text-sm text-slate-500">Kéo thả hoặc <span className="text-emerald-600 font-medium">chọn file</span></p>
                      <p className="text-xs text-slate-400 mt-0.5">CSV, JSON, XLSX</p>
                    </div>
                  )}
                </div>
                {fileHash && (
                  <p className="text-xs text-slate-400 mt-2 font-mono break-all bg-slate-50 p-2 rounded-lg border border-slate-100">{fileHash}</p>
                )}
              </div>
              <div className="md:col-span-2">
                <button
                  type="submit"
                  disabled={uploading}
                  className="bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 disabled:cursor-not-allowed text-white px-6 py-2.5 rounded-xl font-medium text-sm transition-colors flex items-center gap-2"
                >
                  {uploading ? (
                    <>
                      <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                      </svg>
                      Đang xử lý...
                    </>
                  ) : (
                    <>
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                      </svg>
                      Đăng Dataset
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>

          {/* Dataset table */}
          <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
              <h2 className="font-semibold text-slate-800">Datasets của tôi</h2>
              <button onClick={fetchMyDatasets} className="flex items-center gap-1.5 text-sm text-slate-500 hover:text-slate-700 transition-colors">
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                </svg>
                Làm mới
              </button>
            </div>

            {loading ? (
              <div className="py-16 text-center text-slate-400 text-sm">Đang tải...</div>
            ) : datasets.length === 0 ? (
              <div className="py-16 text-center">
                <p className="text-slate-500 font-medium">Chưa có dataset nào</p>
                <p className="text-slate-400 text-sm mt-1">Hãy đăng dataset đầu tiên của bạn!</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-100">
                      <th className="text-left px-6 py-3 text-xs font-medium text-slate-500 uppercase tracking-wider">Dataset ID</th>
                      <th className="text-left px-6 py-3 text-xs font-medium text-slate-500 uppercase tracking-wider">Tên</th>
                      <th className="text-left px-6 py-3 text-xs font-medium text-slate-500 uppercase tracking-wider">Danh mục</th>
                      <th className="text-right px-6 py-3 text-xs font-medium text-slate-500 uppercase tracking-wider">Giá</th>
                      <th className="text-center px-6 py-3 text-xs font-medium text-slate-500 uppercase tracking-wider">Trạng thái</th>
                      <th className="text-left px-6 py-3 text-xs font-medium text-slate-500 uppercase tracking-wider">Ngày tạo</th>
                      <th className="text-center px-6 py-3 text-xs font-medium text-slate-500 uppercase tracking-wider">Giao dịch</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-50">
                    {datasets.map((d) => {
                      const s = STATUS_STYLES[d.status] || { dot: 'bg-slate-300', badge: 'bg-slate-100 text-slate-600', label: d.status };
                      return (
                        <tr key={d.datasetID} className={`hover:bg-slate-50 transition-colors ${selectedDataset?.datasetID === d.datasetID ? 'bg-emerald-50' : ''}`}>
                          <td className="px-6 py-4 font-mono text-xs text-slate-500">{d.datasetID}</td>
                          <td className="px-6 py-4 font-medium text-slate-800">{d.name}</td>
                          <td className="px-6 py-4">
                            <span className="text-xs text-slate-500 bg-slate-100 px-2 py-1 rounded-full">{d.category}</span>
                          </td>
                          <td className="px-6 py-4 text-right font-semibold text-slate-700">{d.price?.toLocaleString()} <span className="text-slate-400 font-normal text-xs">VND</span></td>
                          <td className="px-6 py-4 text-center">
                            <span className={`inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-full ${s.badge}`}>
                              <span className={`w-1.5 h-1.5 rounded-full ${s.dot}`} />
                              {s.label}
                            </span>
                            {d.status === 'REJECTED' && d.rejectReason && (
                              <p className="text-xs text-rose-500 mt-1">{d.rejectReason}</p>
                            )}
                          </td>
                          <td className="px-6 py-4 text-slate-400 text-xs">{d.createdAt?.slice(0, 10)}</td>
                          <td className="px-6 py-4 text-center">
                            <button
                              onClick={() => setSelectedDataset(selectedDataset?.datasetID === d.datasetID ? null : d)}
                              className={`text-xs font-medium px-3 py-1.5 rounded-lg transition-colors ${
                                selectedDataset?.datasetID === d.datasetID
                                  ? 'bg-emerald-100 text-emerald-700 hover:bg-emerald-200'
                                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                              }`}
                            >
                              {selectedDataset?.datasetID === d.datasetID ? 'Đóng' : 'Xem'}
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Panel lịch sử giao dịch */}
          {selectedDataset && (
            <DatasetOrdersPanel
              dataset={selectedDataset}
              onClose={() => setSelectedDataset(null)}
            />
          )}
        </main>
      </div>
    </>
  );
}

// ═══════════════════════════════════════════
// Component — Lịch sử giao dịch theo Dataset
// ═══════════════════════════════════════════

function DatasetOrdersPanel({
  dataset,
  onClose,
}: {
  dataset: Dataset;
  onClose: () => void;
}) {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(false);
  const [fetched, setFetched] = useState(false);

  useEffect(() => {
    setLoading(true);
    setFetched(false);
    fetch(`/api/orders/by-dataset?datasetID=${encodeURIComponent(dataset.datasetID)}`, {
      headers: { 'x-role': 'provider' },
    })
      .then((r) => r.json())
      .then((data) => {
        setOrders(data.orders ?? []);
        setLoading(false);
        setFetched(true);
      })
      .catch(() => {
        setLoading(false);
        setFetched(true);
      });
  }, [dataset.datasetID]);

  const totalRevenue = orders.reduce((sum, o) => sum + (o.price ?? 0), 0);

  return (
    <div className="mt-5 bg-white rounded-2xl shadow-sm border border-emerald-100 overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
        <div>
          <h3 className="font-semibold text-slate-800 flex items-center gap-2">
            <span className="w-6 h-6 bg-emerald-100 rounded-lg flex items-center justify-center">
              <svg className="w-3.5 h-3.5 text-emerald-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
              </svg>
            </span>
            Lịch sử giao dịch
          </h3>
          <p className="text-xs text-slate-400 mt-0.5 font-mono">{dataset.datasetID} · {dataset.name}</p>
        </div>
        <button
          onClick={onClose}
          className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-slate-100 text-slate-400 hover:text-slate-600 transition-colors"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>

      {/* Stats mini */}
      {fetched && (
        <div className="grid grid-cols-3 gap-4 px-6 py-4 bg-slate-50 border-b border-slate-100">
          <div>
            <p className="text-xs text-slate-400">Tổng giao dịch</p>
            <p className="text-lg font-bold text-slate-800">{orders.length}</p>
          </div>
          <div>
            <p className="text-xs text-slate-400">Buyers</p>
            <p className="text-lg font-bold text-slate-800">
              {new Set(orders.map((o) => o.buyerName)).size}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-400">Doanh thu</p>
            <p className="text-lg font-bold text-emerald-600">
              {totalRevenue.toLocaleString()} <span className="text-sm font-normal text-slate-400">VND</span>
            </p>
          </div>
        </div>
      )}

      {/* Body */}
      {loading && (
        <div className="py-12 text-center text-slate-400 text-sm">Đang tải giao dịch...</div>
      )}

      {!loading && fetched && orders.length === 0 && (
        <div className="py-12 text-center">
          <div className="w-12 h-12 bg-slate-100 rounded-xl flex items-center justify-center mx-auto mb-3">
            <svg className="w-6 h-6 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
            </svg>
          </div>
          <p className="text-slate-500 font-medium text-sm">Chưa có giao dịch</p>
          <p className="text-slate-400 text-xs mt-1">Dataset này chưa được mua lần nào</p>
        </div>
      )}

      {!loading && orders.length > 0 && (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-100">
                <th className="text-left px-6 py-3 text-xs font-medium text-slate-500 uppercase tracking-wider">Order ID</th>
                <th className="text-left px-6 py-3 text-xs font-medium text-slate-500 uppercase tracking-wider">Buyer</th>
                <th className="text-right px-6 py-3 text-xs font-medium text-slate-500 uppercase tracking-wider">Giá</th>
                <th className="text-center px-6 py-3 text-xs font-medium text-slate-500 uppercase tracking-wider">Thanh toán</th>
                <th className="text-center px-6 py-3 text-xs font-medium text-slate-500 uppercase tracking-wider">Truy cập</th>
                <th className="text-left px-6 py-3 text-xs font-medium text-slate-500 uppercase tracking-wider">Thời gian</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {orders.map((o) => (
                <tr key={o.orderID} className="hover:bg-slate-50 transition-colors">
                  <td className="px-6 py-3.5 font-mono text-xs text-slate-400">{o.orderID}</td>
                  <td className="px-6 py-3.5">
                    <p className="font-medium text-slate-700 text-sm">{o.buyerName}</p>
                    <p className="text-xs text-slate-400 font-mono">{o.buyer}</p>
                  </td>
                  <td className="px-6 py-3.5 text-right font-semibold text-slate-700">
                    {o.price?.toLocaleString()} <span className="text-slate-400 font-normal text-xs">{o.currency}</span>
                  </td>
                  <td className="px-6 py-3.5 text-center">
                    <span className={`inline-flex items-center gap-1 text-xs font-medium px-2.5 py-1 rounded-full ${
                      o.paymentStatus === 'PAID'
                        ? 'bg-emerald-50 text-emerald-700'
                        : 'bg-amber-50 text-amber-700'
                    }`}>
                      <span className={`w-1.5 h-1.5 rounded-full ${o.paymentStatus === 'PAID' ? 'bg-emerald-500' : 'bg-amber-400'}`} />
                      {o.paymentStatus}
                    </span>
                  </td>
                  <td className="px-6 py-3.5 text-center">
                    {o.accessGranted ? (
                      <span className="inline-flex items-center gap-1 text-xs text-emerald-600 font-medium">
                        <svg className="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                        </svg>
                        Được cấp
                      </span>
                    ) : (
                      <span className="text-xs text-rose-400 font-medium">Từ chối</span>
                    )}
                  </td>
                  <td className="px-6 py-3.5 text-slate-400 text-xs">
                    {o.createdAt?.slice(0, 19).replace('T', ' ')}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
