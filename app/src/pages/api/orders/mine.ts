// pages/api/orders/mine.ts
// GET /api/orders/mine — Org3MSP: xem orders của buyer hiện tại

import { NextApiRequest, NextApiResponse } from 'next';
import { withContract, getRoleFromRequest } from '@/lib/fabric/connect';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'GET') return res.status(405).end();

  const role = getRoleFromRequest(req);
  if (role !== 'buyer') {
    return res.status(403).json({ error: 'ERR_UNAUTHORIZED: Chỉ Buyer mới được xem orders' });
  }

  try {
    const resultBytes = await withContract(role, async (contract) => {
      return await contract.evaluateTransaction('GetOrdersByBuyer');
    });

    const orders = JSON.parse(Buffer.from(resultBytes).toString());
    return res.status(200).json({ orders: orders || [], total: (orders || []).length });
  } catch (err: unknown) {
    return res.status(500).json({ error: err instanceof Error ? err.message : String(err) });
  }
}
