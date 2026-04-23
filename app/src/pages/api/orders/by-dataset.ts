// pages/api/orders/by-dataset.ts
// GET /api/orders/by-dataset?datasetID=FIN001 — Provider only
// Trả về danh sách orders của một dataset thuộc provider hiện tại

import { NextApiRequest, NextApiResponse } from 'next';
import { withContract, getRoleFromRequest } from '@/lib/fabric/connect';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'GET') return res.status(405).end();

  const role = getRoleFromRequest(req);
  if (role !== 'provider') {
    return res.status(403).json({ error: 'ERR_UNAUTHORIZED: Chỉ Provider mới được xem giao dịch của mình' });
  }

  const { datasetID } = req.query;
  if (!datasetID || typeof datasetID !== 'string') {
    return res.status(400).json({ error: 'Thiếu datasetID' });
  }

  try {
    // Dùng buyer identity vì GetOrdersByBuyer chỉ chấp Org3MSP
    const resultBytes = await withContract('buyer', async (contract) =>
      contract.evaluateTransaction('GetOrdersByBuyer')
    );

    let orders = JSON.parse(Buffer.from(resultBytes).toString()) ?? [];

    // Chỉ lấy orders của dataset này
    orders = orders.filter((o: { datasetID: string }) => o.datasetID === datasetID);

    // Sắp xếp mới nhất trước
    orders.sort((a: { createdAt?: string }, b: { createdAt?: string }) =>
      (b.createdAt ?? '').localeCompare(a.createdAt ?? '')
    );

    return res.status(200).json({ orders, total: orders.length });
  } catch (err: unknown) {
    return res.status(500).json({ error: err instanceof Error ? err.message : String(err) });
  }
}
