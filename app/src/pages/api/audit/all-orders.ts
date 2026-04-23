// pages/api/audit/all-orders.ts
// GET /api/audit/all-orders?buyer=Org3MSP&datasetID=DS-001  — Regulator only
// Trả về tất cả orders (dùng buyer identity nội bộ vì chaincode giới hạn Org3MSP)

import { NextApiRequest, NextApiResponse } from 'next';
import { withContract, getRoleFromRequest } from '@/lib/fabric/connect';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'GET') return res.status(405).end();

  const role = getRoleFromRequest(req);
  if (role !== 'regulator') {
    return res.status(403).json({ error: 'ERR_UNAUTHORIZED: Chỉ Regulator mới được xem toàn bộ orders' });
  }

  const { datasetID, buyer } = req.query;

  try {
    // Dùng buyer identity nội bộ — chaincode GetOrdersByBuyer chỉ chấp Org3MSP
    const resultBytes = await withContract('buyer', async (contract) =>
      contract.evaluateTransaction('GetOrdersByBuyer')
    );

    let orders = JSON.parse(Buffer.from(resultBytes).toString()) ?? [];

    // Filter tùy chọn
    if (datasetID) orders = orders.filter((o: { datasetID: string }) => o.datasetID === String(datasetID));
    if (buyer)     orders = orders.filter((o: { buyer: string; buyerName: string }) =>
      o.buyer === String(buyer) || o.buyerName === String(buyer)
    );

    // Sắp xếp mới nhất trước
    orders.sort((a: { createdAt?: string }, b: { createdAt?: string }) =>
      (b.createdAt ?? '').localeCompare(a.createdAt ?? '')
    );

    return res.status(200).json({ orders, total: orders.length });
  } catch (err: unknown) {
    return res.status(500).json({ error: err instanceof Error ? err.message : String(err) });
  }
}
