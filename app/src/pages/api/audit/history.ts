// pages/api/audit/history.ts
// GET /api/audit/history?key=DATASET_FIN001 — Org1MSP (Regulator) only

import { NextApiRequest, NextApiResponse } from 'next';
import { withContract, getRoleFromRequest } from '@/lib/fabric/connect';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'GET') return res.status(405).end();

  const role = getRoleFromRequest(req);
  if (role !== 'regulator') {
    return res.status(403).json({ error: 'ERR_UNAUTHORIZED: Chỉ Regulator mới được xem audit history' });
  }

  const { key, type } = req.query;
  if (!key) return res.status(400).json({ error: 'Tham số key là bắt buộc' });

  // Auto-resolve full ledger key:
  //  type=dataset  →  DATASET_<key>
  //  type=order    →  ORDER_<key>
  //  no type       →  dùng key nguyên (nếu đã có prefix) hoặc thử dataset trước
  const rawKey = String(key);
  let ledgerKey: string;
  if (type === 'order') {
    ledgerKey = rawKey.startsWith('ORDER_') ? rawKey : `ORDER_${rawKey}`;
  } else if (type === 'dataset') {
    ledgerKey = rawKey.startsWith('DATASET_') ? rawKey : `DATASET_${rawKey}`;
  } else if (rawKey.startsWith('DATASET_') || rawKey.startsWith('ORDER_')) {
    ledgerKey = rawKey;
  } else {
    ledgerKey = `DATASET_${rawKey}`;
  }

  try {
    const resultBytes = await withContract(role, async (contract) => {
      return await contract.evaluateTransaction('GetHistory', ledgerKey);
    });

    const historyStr = Buffer.from(resultBytes).toString();
    const history = JSON.parse(historyStr);

    return res.status(200).json({ key: ledgerKey, history: history || [] });
  } catch (err: unknown) {
    return res.status(500).json({ error: err instanceof Error ? err.message : String(err) });
  }
}
