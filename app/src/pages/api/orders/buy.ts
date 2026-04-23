// pages/api/orders/buy.ts
// POST /api/orders/buy — Org3MSP (Buyer) mua dataset

import { NextApiRequest, NextApiResponse } from 'next';
import { withContract, getRoleFromRequest } from '@/lib/fabric/connect';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') return res.status(405).end();

  const role = getRoleFromRequest(req);
  if (role !== 'buyer') {
    return res.status(403).json({ error: 'ERR_UNAUTHORIZED: Chỉ Buyer (Org3) mới được mua dataset' });
  }

  const { orderID, datasetID, buyerName } = req.body;
  if (!orderID || !datasetID) {
    return res.status(400).json({ error: 'orderID và datasetID là bắt buộc' });
  }

  try {
    await withContract(role, async (contract) => {
      await contract.submitTransaction('BuyDataset', orderID, datasetID, buyerName || 'Anonymous Buyer');
    });

    return res.status(201).json({
      success: true,
      orderID,
      datasetID,
      paymentStatus: 'PAID',
      accessGranted: true,
    });
  } catch (err: unknown) {
    return res.status(400).json({ error: err instanceof Error ? err.message : String(err) });
  }
}
