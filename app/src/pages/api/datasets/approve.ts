// pages/api/datasets/approve.ts
// POST /api/datasets/approve — Org1MSP (Regulator) duyệt dataset

import { NextApiRequest, NextApiResponse } from 'next';
import { withContract, getRoleFromRequest } from '@/lib/fabric/connect';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') return res.status(405).end();

  const role = getRoleFromRequest(req);
  if (role !== 'regulator') {
    return res.status(403).json({ error: 'ERR_UNAUTHORIZED: Chỉ Regulator (Org1) mới được approve' });
  }

  const { datasetID } = req.body;
  if (!datasetID) return res.status(400).json({ error: 'ERR_INVALID_INPUT: datasetID là bắt buộc' });

  try {
    await withContract(role, async (contract) => {
      await contract.submitTransaction('ApproveDataset', datasetID);
    });

    return res.status(200).json({ success: true, datasetID, status: 'AVAILABLE' });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    return res.status(400).json({ error: msg });
  }
}
