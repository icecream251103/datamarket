// pages/api/datasets/pending.ts
// GET /api/datasets/pending — Org1MSP: list PENDING_APPROVAL cho Regulator panel

import { NextApiRequest, NextApiResponse } from 'next';
import { withContract, getRoleFromRequest } from '@/lib/fabric/connect';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'GET') return res.status(405).end();

  const role = getRoleFromRequest(req);
  if (role !== 'regulator') {
    return res.status(403).json({ error: 'ERR_UNAUTHORIZED: Chỉ Regulator mới được xem pending datasets' });
  }

  try {
    const resultBytes = await withContract(role, async (contract) => {
      return await contract.evaluateTransaction('QueryPendingDatasets');
    });

    const datasets = JSON.parse(Buffer.from(resultBytes).toString());
    return res.status(200).json({ datasets: datasets || [], total: (datasets || []).length });
  } catch (err: unknown) {
    return res.status(500).json({ error: err instanceof Error ? err.message : String(err) });
  }
}
