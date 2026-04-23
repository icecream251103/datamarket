// pages/api/health.ts — Health check endpoint
// GET /api/health — kiểm tra app + Fabric connection

import { NextApiRequest, NextApiResponse } from 'next';
import { getFabricGateway } from '@/lib/fabric/connect';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const status: Record<string, unknown> = {
    app: 'ok',
    timestamp: new Date().toISOString(),
    channel: process.env.FABRIC_CHANNEL || 'pppchannel',
    chaincode: process.env.FABRIC_CHAINCODE || 'marketplace',
  };

  // Quick check: kết nối Fabric với buyer identity
  try {
    const { gateway, contract } = await getFabricGateway('buyer');
    // Evaluate một transaction đơn giản để test connection
    await contract.evaluateTransaction('QueryDatasetsAvailable', '');
    gateway.close();
    status.fabric = 'connected';
  } catch (err) {
    status.fabric = 'error';
    status.fabricError = err instanceof Error ? err.message : String(err);
  }

  const httpStatus = status.fabric === 'connected' ? 200 : 503;
  return res.status(httpStatus).json(status);
}
