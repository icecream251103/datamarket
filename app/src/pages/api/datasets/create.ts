// pages/api/datasets/create.ts
// POST /api/datasets/create — Org2MSP (Provider) đăng dataset mới

import { NextApiRequest, NextApiResponse } from 'next';
import { withContract, getRoleFromRequest } from '@/lib/fabric/connect';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const role = getRoleFromRequest(req);
  if (role !== 'provider') {
    return res.status(403).json({ error: 'ERR_UNAUTHORIZED: Chỉ Provider (Org2) mới được đăng dataset' });
  }

  const { datasetID, name, category, description, price, fileHash, fileType, offchainPath, ownerName, fileSize } = req.body;

  if (!datasetID || !name || !category || !fileHash) {
    return res.status(400).json({ error: 'ERR_INVALID_INPUT: Thiếu field bắt buộc' });
  }

  try {
    const txIDBytes = await withContract(role, async (contract) => {
      return await contract.submitTransaction(
        'CreateDataset',
        datasetID,
        name,
        category,
        description || '',
        String(price || 0),
        fileHash,
        fileType || 'csv',
        offchainPath || '',
        ownerName || '',
        String(fileSize || 0),
      );
    });

    return res.status(201).json({
      success: true,
      txID: Buffer.from(txIDBytes).toString('hex') || 'committed',
      datasetID,
      status: 'PENDING_APPROVAL',
    });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    return res.status(400).json({ error: msg });
  }
}
