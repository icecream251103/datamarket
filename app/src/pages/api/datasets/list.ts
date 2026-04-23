// pages/api/datasets/list.ts
// GET /api/datasets/list?category=credit_score  — Any role

import { NextApiRequest, NextApiResponse } from 'next';
import { withContract, getRoleFromRequest } from '@/lib/fabric/connect';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'GET') return res.status(405).end();

  const role = getRoleFromRequest(req);
  const { category = '' } = req.query;

  try {
    const resultBytes = await withContract(role, async (contract) => {
      return await contract.evaluateTransaction('QueryDatasetsAvailable', String(category));
    });

    const datasets = JSON.parse(Buffer.from(resultBytes).toString());
    return res.status(200).json({ datasets: datasets || [], total: (datasets || []).length });
  } catch (err: unknown) {
    return res.status(500).json({ error: err instanceof Error ? err.message : String(err) });
  }
}
