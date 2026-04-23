// pages/api/audit/all-datasets.ts
// GET /api/audit/all-datasets?owner=Org2MSP  — Regulator only
// Trả về ALL datasets (AVAILABLE + PENDING_APPROVAL) có thể filter theo owner

import { NextApiRequest, NextApiResponse } from 'next';
import { withContract, getRoleFromRequest } from '@/lib/fabric/connect';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'GET') return res.status(405).end();

  const role = getRoleFromRequest(req);
  if (role !== 'regulator') {
    return res.status(403).json({ error: 'ERR_UNAUTHORIZED: Chỉ Regulator mới được xem toàn bộ datasets' });
  }

  const { owner, status } = req.query;

  try {
    // Chạy 2 queries song song: AVAILABLE + PENDING
    const [availableBytes, pendingBytes] = await Promise.all([
      withContract(role, async (contract) =>
        contract.evaluateTransaction('QueryDatasetsAvailable', '')
      ),
      withContract(role, async (contract) =>
        contract.evaluateTransaction('QueryPendingDatasets')
      ),
    ]);

    const available = JSON.parse(Buffer.from(availableBytes).toString()) ?? [];
    const pending   = JSON.parse(Buffer.from(pendingBytes).toString())   ?? [];

    // Gộp, loại trùng (theo datasetID)
    const seen = new Set<string>();
    let all = [...available, ...pending].filter((d) => {
      if (seen.has(d.datasetID)) return false;
      seen.add(d.datasetID);
      return true;
    });

    // Filter tùy chọn
    if (owner)  all = all.filter((d) => d.owner === owner || d.ownerName === owner);
    if (status) all = all.filter((d) => d.status === String(status).toUpperCase());

    // Sắp xếp mới nhất trước
    all.sort((a, b) => (b.createdAt ?? '').localeCompare(a.createdAt ?? ''));

    return res.status(200).json({ datasets: all, total: all.length });
  } catch (err: unknown) {
    return res.status(500).json({ error: err instanceof Error ? err.message : String(err) });
  }
}
