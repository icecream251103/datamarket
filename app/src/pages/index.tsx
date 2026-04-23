/**
 * pages/index.tsx — Buyer Marketplace (Org3)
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
  ownerName: string;
  description: string;
  fileType: string;
  fileSize: number;
  createdAt: string;
}

const CATEGORIES = [
  { value: '', label: 'Tất cả' },
  { value: 'credit_score', label: 'Credit Score' },
  { value: 'transaction', label: 'Transaction' },
  { value: 'risk', label: 'Risk' },
  { value: 'other', label: 'Other' },
];

function Sidebar() {
  return (
    <aside className="fixed inset-y-0 left-0 w-60 bg-slate-900 flex flex-col z-30">
      <div className="px-5 py-5 border-b border-slate-800">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-indigo-600 flex items-center justify-center text-white font-bold text-sm">P</div>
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
          <Link href="/provider" className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-slate-400 hover:bg-slate-800 hover:text-white text-xs transition-colors">
            <div className="w-6 h-6 rounded-md bg-emerald-600 flex items-center justify-center text-white font-bold text-xs flex-shrink-0">P</div>
            <div>
              <p className="font-medium leading-tight">Provider</p>
              <p className="text-slate-500 text-[10px]">Org2MSP</p>
            </div>
          </Link>
          <div className="flex items-center gap-2.5 px-3 py-2 rounded-lg bg-indigo-600 text-white text-xs">
            <div className="w-6 h-6 rounded-md bg-indigo-400 flex items-center justify-center text-white font-bold text-xs flex-shrink-0">B</div>
            <div>
              <p className="font-medium leading-tight">Buyer</p>
              <p className="text-indigo-200 text-[10px]">Org3MSP ✓</p>
            </div>
          </div>
        </div>
      </div>

      <nav className="px-3 pt-5 flex-1">
        <p className="text-slate-500 text-xs font-medium uppercase tracking-wider mb-2 px-2">Menu</p>
        <ul className="space-y-1">
          <li>
            <Link href="/" className="flex items-center gap-3 px-3 py-2.5 rounded-lg bg-indigo-600 text-white text-sm font-medium">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 7h18M3 12h18M3 17h18" />
              </svg>
              Marketplace
            </Link>
          </li>
          <li>
            <Link href="/orders" className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-slate-400 hover:bg-slate-800 hover:text-white text-sm transition-colors">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
              </svg>
              Đơn hàng của tôi
            </Link>
          </li>
          <li>
            <Link href="/provider" className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-slate-400 hover:bg-slate-800 hover:text-white text-sm transition-colors">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
              </svg>
              Provider Dashboard
            </Link>
          </li>
          <li>
            <Link href="/regulator" className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-slate-400 hover:bg-slate-800 hover:text-white text-sm transition-colors">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
              </svg>
              Regulator
            </Link>
          </li>
        </ul>
      </nav>

      <div className="px-5 py-4 border-t border-slate-800">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-full bg-indigo-500 flex items-center justify-center text-white text-xs font-bold">B</div>
          <div>
            <p className="text-slate-200 text-xs font-medium">Buyer</p>
            <p className="text-slate-500 text-xs">Org3MSP</p>
          </div>
        </div>
      </div>
    </aside>
  );
}

export default function MarketplacePage() {
  const [datasets, setDatasets] = useState<Dataset[]>([]);
  const [loading, setLoading] = useState(false);
  const [category, setCategory] = useState('');
  const [buying, setBuying] = useState<string | null>(null);
  const [msg, setMsg] = useState('');
  const [msgSuccess, setMsgSuccess] = useState(false);
  const [buyerName, setBuyerName] = useState('Anonymous Buyer');

  useEffect(() => { fetchDatasets(); }, [category]);

  async function fetchDatasets() {
    setLoading(true);
    try {
      const params = category ? `?category=${encodeURIComponent(category)}` : '';
      const res = await fetch(`/api/datasets/list${params}`, { headers: { 'x-role': 'buyer' } });
      const data = await res.json();
      setDatasets(data.datasets || []);
    } catch {
      setDatasets([]);
    }
    setLoading(false);
  }

  async function handleBuy(dataset: Dataset) {
    setBuying(dataset.datasetID);
    setMsg('');
    const orderID = `ORD-${Date.now()}`;
    try {
      const res = await fetch('/api/orders/buy', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-role': 'buyer' },
        body: JSON.stringify({ orderID, datasetID: dataset.datasetID, buyerName }),
      });
      const data = await res.json();
      if (data.success) {
        setMsgSuccess(true);
        setMsg(`Mua thành công "${dataset.name}"! Mã đơn: ${orderID}`);
      } else {
        setMsgSuccess(false);
        setMsg(`Lỗi: ${data.error}`);
      }
    } catch {
      setMsgSuccess(false);
      setMsg('Lỗi kết nối máy chủ');
    }
    setBuying(null);
    setTimeout(() => setMsg(''), 8000);
  }

  const formatPrice = (price: number) =>
    new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(price);

  const formatSize = (bytes: number) => {
    if (!bytes) return '—';
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / 1024 / 1024).toFixed(2)} MB`;
  };

  return (
    <>
      <Head><title>Marketplace — PPP Financial Data</title></Head>
      <div className="flex min-h-screen bg-slate-50">
        <Sidebar />

        <main className="ml-60 flex-1 p-8">
          {/* Header */}
          <div className="mb-8 flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-slate-900">Marketplace</h1>
              <p className="text-slate-500 text-sm mt-1">Khám phá và mua dataset tài chính trên blockchain</p>
            </div>
            <div className="flex items-center gap-3">
              <label className="text-sm text-slate-500 font-medium">Tên người mua:</label>
              <input
                className="border border-slate-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent w-48"
                value={buyerName}
                onChange={(e) => setBuyerName(e.target.value)}
                placeholder="Tên của bạn"
              />
            </div>
          </div>

          {/* Toast */}
          {msg && (
            <div className={`mb-6 flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium ${
              msgSuccess
                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                : 'bg-rose-50 text-rose-700 border border-rose-200'
            }`}>
              <span className={`w-2 h-2 rounded-full flex-shrink-0 ${msgSuccess ? 'bg-emerald-500' : 'bg-rose-500'}`} />
              {msg}
            </div>
          )}

          {/* Category filter */}
          <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-4 mb-6 flex items-center gap-3 flex-wrap">
            <span className="text-sm font-medium text-slate-600">Danh mục:</span>
            {CATEGORIES.map(({ value, label }) => (
              <button
                key={value}
                onClick={() => setCategory(value)}
                className={`px-4 py-1.5 rounded-full text-sm font-medium transition-colors ${
                  category === value
                    ? 'bg-indigo-600 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {label}
              </button>
            ))}
            <button
              onClick={fetchDatasets}
              className="ml-auto flex items-center gap-1.5 text-sm text-slate-500 hover:text-slate-700 transition-colors"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
              </svg>
              Làm mới
            </button>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-3 gap-5 mb-6">
            {[
              { label: 'Dataset khả dụng', value: datasets.length, color: 'text-slate-900' },
              { label: 'Credit Score', value: datasets.filter((d) => d.category === 'credit_score').length, color: 'text-indigo-600' },
              { label: 'Transaction / Risk', value: datasets.filter((d) => d.category === 'transaction' || d.category === 'risk').length, color: 'text-emerald-600' },
            ].map(({ label, value, color }) => (
              <div key={label} className="bg-white rounded-2xl p-5 shadow-sm border border-slate-100">
                <p className="text-slate-500 text-sm">{label}</p>
                <p className={`text-3xl font-bold mt-1 ${color}`}>{value}</p>
              </div>
            ))}
          </div>

          {/* Dataset grid */}
          {loading ? (
            <div className="flex items-center justify-center py-20">
              <div className="w-8 h-8 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin" />
              <span className="ml-3 text-slate-500 text-sm">Đang tải...</span>
            </div>
          ) : datasets.length === 0 ? (
            <div className="bg-white rounded-2xl shadow-sm border border-slate-100 py-20 text-center">
              <svg className="w-12 h-12 text-slate-300 mx-auto mb-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4" />
              </svg>
              <p className="text-slate-500 text-sm">Không có dataset nào khả dụng</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
              {datasets.map((ds) => (
                <div key={ds.datasetID} className="bg-white rounded-2xl shadow-sm border border-slate-100 p-5 flex flex-col gap-4 hover:shadow-md transition-shadow">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex-1 min-w-0">
                      <h3 className="font-semibold text-slate-800 text-sm leading-tight truncate">{ds.name || ds.datasetID}</h3>
                      <p className="text-xs text-slate-400 mt-0.5">{ds.datasetID}</p>
                    </div>
                    <span className="flex-shrink-0 text-xs font-medium bg-indigo-50 text-indigo-700 px-2.5 py-1 rounded-full capitalize">
                      {ds.category?.replace('_', ' ') || '—'}
                    </span>
                  </div>

                  {ds.description && (
                    <p className="text-xs text-slate-500 line-clamp-2">{ds.description}</p>
                  )}

                  <div className="grid grid-cols-2 gap-2 text-xs text-slate-500">
                    <div>
                      <span className="text-slate-400">Nhà cung cấp</span>
                      <p className="font-medium text-slate-700 truncate">{ds.ownerName || '—'}</p>
                    </div>
                    <div>
                      <span className="text-slate-400">Kích thước</span>
                      <p className="font-medium text-slate-700">{formatSize(ds.fileSize)}</p>
                    </div>
                    <div>
                      <span className="text-slate-400">Định dạng</span>
                      <p className="font-medium text-slate-700 uppercase">{ds.fileType || '—'}</p>
                    </div>
                    <div>
                      <span className="text-slate-400">Ngày đăng</span>
                      <p className="font-medium text-slate-700">
                        {ds.createdAt ? new Date(ds.createdAt).toLocaleDateString('vi-VN') : '—'}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between mt-auto pt-3 border-t border-slate-100">
                    <span className="text-lg font-bold text-indigo-600">{formatPrice(ds.price)}</span>
                    <button
                      onClick={() => handleBuy(ds)}
                      disabled={buying === ds.datasetID}
                      className="flex items-center gap-1.5 bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-300 text-white text-sm font-medium px-4 py-2 rounded-xl transition-colors"
                    >
                      {buying === ds.datasetID ? (
                        <>
                          <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                          Đang mua...
                        </>
                      ) : (
                        <>
                          <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z" />
                          </svg>
                          Mua ngay
                        </>
                      )}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </main>
      </div>
    </>
  );
}
