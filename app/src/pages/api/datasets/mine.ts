// pages/api/datasets/mine.ts
// GET /api/datasets/mine — Org2MSP: datasets của Provider hiện tại

import { NextApiRequest, NextApiResponse } from 'next';
import { withContract, getRoleFromRequest } from '@/lib/fabric/connect';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'GET') return res.status(405).end();

  const role = getRoleFromRequest(req);
  if (role !== 'provider') {
    return res.status(403).json({ error: 'ERR_UNAUTHORIZED: Chỉ Provider (Org2) mới được xem datasets của mình' });
  }

  try {
    const resultBytes = await withContract(role, async (contract) => {
      return await contract.evaluateTransaction('QueryDatasetsByOwner');
    });

    const datasets = JSON.parse(Buffer.from(resultBytes).toString());
    return res.status(200).json({ datasets: datasets || [], total: (datasets || []).length });
  } catch (err: unknown) {
    return res.status(500).json({ error: err instanceof Error ? err.message : String(err) });
  }
}
