/**
 * pages/orders.tsx — My Orders (Buyer — Org3)
 */
'use client';
import { useState, useEffect } from 'react';
import Head from 'next/head';
import Link from 'next/link';

interface Order {
  orderID: string;
  datasetID: string;
  buyerName: string;
  price: number;
  currency: string;
  paymentStatus: string;
  paymentRef: string;
  accessGranted: boolean;
  createdAt: string;
}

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
            <Link href="/" className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-slate-400 hover:bg-slate-800 hover:text-white text-sm transition-colors">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 7h18M3 12h18M3 17h18" />
              </svg>
              Marketplace
            </Link>
          </li>
          <li>
            <Link href="/orders" className="flex items-center gap-3 px-3 py-2.5 rounded-lg bg-indigo-600 text-white text-sm font-medium">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
              </svg>
              Đơn hàng của tôi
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

export default function OrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => { fetchOrders(); }, []);

  async function fetchOrders() {
    setLoading(true);
    try {
      const res = await fetch('/api/orders/mine', { headers: { 'x-role': 'buyer' } });
      const data = await res.json();
      setOrders(data.orders || []);
    } catch {
      console.error('Failed to fetch orders');
    }
    setLoading(false);
  }

  async function handleDownload(datasetID: string) {
    try {
      const res = await fetch(`/api/datasets/download?datasetID=${datasetID}`, {
        headers: { 'x-role': 'buyer' },
      });
      if (!res.ok) {
        const err = await res.json();
        alert(`Không thể tải: ${err.error}`);
        return;
      }
      const disposition = res.headers.get('Content-Disposition') ?? '';
      const match = disposition.match(/filename="?([^";\s]+)"?/);
      const filename = match?.[1] ?? `${datasetID}`;
      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      a.remove();
    } catch {
      alert('Lỗi khi tải file');
    }
  }

  const paid = orders.filter((o) => o.paymentStatus === 'PAID').length;
  const granted = orders.filter((o) => o.accessGranted).length;

  return (
    <>
      <Head><title>My Orders — PPP Marketplace</title></Head>
      <div className="flex min-h-screen bg-slate-50">
        <Sidebar />

        <main className="ml-60 flex-1 p-8">
          {/* Header */}
          <div className="mb-8">
            <h1 className="text-2xl font-bold text-slate-900">Đơn hàng của tôi</h1>
            <p className="text-slate-500 text-sm mt-1">Theo dõi trạng thái thanh toán và quyền truy cập dataset</p>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-3 gap-5 mb-8">
            {[
              { label: 'Tổng đơn hàng', value: orders.length, color: 'text-slate-900' },
              { label: 'Đã thanh toán', value: paid, color: 'text-emerald-600' },
              { label: 'Đã cấp quyền', value: granted, color: 'text-indigo-600' },
            ].map(({ label, value, color }) => (
              <div key={label} className="bg-white rounded-2xl p-5 shadow-sm border border-slate-100">
                <p className="text-slate-500 text-sm">{label}</p>
                <p className={`text-3xl font-bold mt-1 ${color}`}>{value}</p>
              </div>
            ))}
          </div>

          {/* Table card */}
          <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
              <h2 className="font-semibold text-slate-800">Danh sách đơn hàng</h2>
              <button
                onClick={fetchOrders}
                className="flex items-center gap-1.5 text-sm text-slate-500 hover:text-slate-700 transition-colors"
              >
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                </svg>
                Làm mới
              </button>
            </div>

            {loading ? (
              <div className="py-16 text-center text-slate-400 text-sm">Đang tải...</div>
            ) : orders.length === 0 ? (
              <div className="py-20 text-center">
                <div className="w-14 h-14 bg-slate-100 rounded-2xl flex items-center justify-center mx-auto mb-3">
                  <svg className="w-7 h-7 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                  </svg>
                </div>
                <p className="text-slate-500 font-medium">Chưa có đơn hàng</p>
                <p className="text-slate-400 text-sm mt-1">
                  <Link href="/" className="text-indigo-600 hover:underline">Mua dataset</Link> để bắt đầu
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-100">
                      <th className="text-left px-6 py-3 text-xs font-medium text-slate-500 uppercase tracking-wider">Order ID</th>
                      <th className="text-left px-6 py-3 text-xs font-medium text-slate-500 uppercase tracking-wider">Dataset</th>
                      <th className="text-right px-6 py-3 text-xs font-medium text-slate-500 uppercase tracking-wider">Giá</th>
                      <th className="text-center px-6 py-3 text-xs font-medium text-slate-500 uppercase tracking-wider">Thanh toán</th>
                      <th className="text-center px-6 py-3 text-xs font-medium text-slate-500 uppercase tracking-wider">Quyền truy cập</th>
                      <th className="text-left px-6 py-3 text-xs font-medium text-slate-500 uppercase tracking-wider">Ngày mua</th>
                      <th className="text-center px-6 py-3 text-xs font-medium text-slate-500 uppercase tracking-wider">Tải file</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-50">
                    {orders.map((o) => (
                      <tr key={o.orderID} className="hover:bg-slate-50 transition-colors">
                        <td className="px-6 py-4 font-mono text-xs text-slate-400">{o.orderID}</td>
                        <td className="px-6 py-4 font-mono text-xs text-indigo-600 font-medium">{o.datasetID}</td>
                        <td className="px-6 py-4 text-right font-semibold text-slate-700">
                          {o.price?.toLocaleString()} <span className="text-slate-400 font-normal">{o.currency}</span>
                        </td>
                        <td className="px-6 py-4 text-center">
                          <span className={`inline-flex items-center gap-1 text-xs font-medium px-2.5 py-1 rounded-full ${
                            o.paymentStatus === 'PAID'
                              ? 'bg-emerald-50 text-emerald-700'
                              : 'bg-amber-50 text-amber-700'
                          }`}>
                            <span className={`w-1.5 h-1.5 rounded-full ${o.paymentStatus === 'PAID' ? 'bg-emerald-500' : 'bg-amber-500'}`} />
                            {o.paymentStatus}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-center">
                          {o.accessGranted ? (
                            <span className="inline-flex items-center gap-1 text-xs text-emerald-600 font-medium">
                              <svg className="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 20 20">
                                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                              </svg>
                              Được cấp
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-xs text-rose-500 font-medium">
                              <svg className="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 20 20">
                                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                              </svg>
                              Bị từ chối
                            </span>
                          )}
                        </td>
                        <td className="px-6 py-4 text-slate-400 text-xs">{o.createdAt?.slice(0, 19).replace('T', ' ')}</td>
                        <td className="px-6 py-4 text-center">
                          {o.accessGranted ? (
                            <button
                              onClick={() => handleDownload(o.datasetID)}
                              className="inline-flex items-center gap-1 bg-indigo-600 hover:bg-indigo-700 text-white text-xs px-3 py-1.5 rounded-lg font-medium transition-colors"
                            >
                              <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                              </svg>
                              Tải về
                            </button>
                          ) : (
                            <span className="text-slate-300 text-xs">—</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {orders.length > 0 && (
              <div className="px-6 py-3 border-t border-slate-100 bg-slate-50">
                <p className="text-xs text-slate-400">
                  Thanh toán là mock. Trạng thái <code className="font-mono bg-white px-1 py-0.5 rounded border border-slate-200">accessGranted</code> được ghi bất biến trên blockchain Hyperledger Fabric.
                </p>
              </div>
            )}
          </div>
        </main>
      </div>
    </>
  );
}
