// pages/api/datasets/reject.ts
import { NextApiRequest, NextApiResponse } from 'next';
import { withContract, getRoleFromRequest } from '@/lib/fabric/connect';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') return res.status(405).end();

  const role = getRoleFromRequest(req);
  if (role !== 'regulator') {
    return res.status(403).json({ error: 'ERR_UNAUTHORIZED: Chỉ Regulator mới được reject' });
  }

  const { datasetID, reason } = req.body;
  if (!datasetID) return res.status(400).json({ error: 'datasetID là bắt buộc' });

  try {
    await withContract(role, async (contract) => {
      await contract.submitTransaction('RejectDataset', datasetID, reason || '');
    });
    return res.status(200).json({ success: true, datasetID, status: 'REJECTED' });
  } catch (err: unknown) {
    return res.status(400).json({ error: err instanceof Error ? err.message : String(err) });
  }
}
