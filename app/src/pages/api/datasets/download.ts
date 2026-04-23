// pages/api/datasets/download.ts
// GET /api/datasets/download?datasetID=FIN001 — Org3MSP (Buyer)
// Verify accessGranted trước khi stream file off-chain

import { NextApiRequest, NextApiResponse } from 'next';
import { withContract, getRoleFromRequest } from '@/lib/fabric/connect';
import fs from 'fs';
import path from 'path';

const OFFCHAIN_DIR = process.env.OFFCHAIN_DATA_DIR
  || path.join(process.cwd(), '..', 'offchain-data');

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'GET') return res.status(405).end();

  const role = getRoleFromRequest(req);
  if (role !== 'buyer') {
    return res.status(403).json({ error: 'ERR_UNAUTHORIZED: Chỉ Buyer mới được download' });
  }

  const { datasetID } = req.query;
  if (!datasetID) return res.status(400).json({ error: 'datasetID là bắt buộc' });

  try {
    // Bước 1: Kiểm tra buyer có order với accessGranted=true cho dataset này
    const ordersBytes = await withContract(role, async (contract) => {
      return await contract.evaluateTransaction('GetOrdersByBuyer');
    });

    const orders = JSON.parse(Buffer.from(ordersBytes).toString());
    const validOrder = (orders || []).find(
      (o: { datasetID: string; accessGranted: boolean }) =>
        o.datasetID === String(datasetID) && o.accessGranted === true
    );

    if (!validOrder) {
      return res.status(403).json({
        error: 'ERR_ACCESS_DENIED: Bạn chưa mua dataset này hoặc chưa được cấp quyền truy cập',
      });
    }

    // Bước 2: Lấy thông tin dataset (off-chain path)
    const datasetBytes = await withContract(role, async (contract) => {
      return await contract.evaluateTransaction('GetDataset', String(datasetID));
    });
    const dataset = JSON.parse(Buffer.from(datasetBytes).toString());

    // Bước 3: Stream file từ off-chain storage
    const fileName = dataset.offchainPath || `${datasetID}.csv`;
    const filePath = path.join(OFFCHAIN_DIR, fileName);

    if (!fs.existsSync(filePath)) {
      return res.status(404).json({ error: `File "${fileName}" không tồn tại trong off-chain storage` });
    }

    // Security: prevent path traversal
    const realPath = fs.realpathSync(filePath);
    const realBase = fs.realpathSync(OFFCHAIN_DIR);
    if (!realPath.startsWith(realBase)) {
      return res.status(403).json({ error: 'ERR_FORBIDDEN: Path traversal detected' });
    }

    const stat = fs.statSync(filePath);
    const ext = path.extname(fileName).toLowerCase();
    const mimeMap: Record<string, string> = {
      '.csv': 'text/csv',
      '.json': 'application/json',
      '.xlsx': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    };

    res.setHeader('Content-Type', mimeMap[ext] || 'application/octet-stream');
    res.setHeader('Content-Length', stat.size);
    res.setHeader('Content-Disposition', `attachment; filename="${fileName}"`);

    const stream = fs.createReadStream(filePath);
    stream.pipe(res);
  } catch (err: unknown) {
    return res.status(500).json({ error: err instanceof Error ? err.message : String(err) });
  }
}

// Disable Next.js body parsing for streaming
export const config = {
  api: {
    responseLimit: false,
  },
};
