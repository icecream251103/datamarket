/**
 * connect.ts — Fabric Gateway connection factory
 * Mỗi role (regulator/provider/buyer) dùng identity riêng
 * Assumption: Crypto materials lấy từ test-network (per CRYPTO_BASE env)
 */

import * as grpc from '@grpc/grpc-js';
import { connect, Contract, Gateway, Identity, Signer, signers } from '@hyperledger/fabric-gateway';
import * as crypto from 'crypto';
import * as fs from 'fs';
import * as path from 'path';

export type Role = 'regulator' | 'provider' | 'buyer';

const CRYPTO_BASE = process.env.CRYPTO_BASE
  || path.join(__dirname, '../../../../fabric/fabric-samples/test-network/organizations');

interface OrgConfig {
  mspId: string;
  certDir: string;
  keyDir: string;
  peerEndpoint: string;
  peerName: string;   // TLS hostname
  tlsCertPath: string;
}

const ORG_CONFIG: Record<Role, OrgConfig> = {
  regulator: {
    mspId: 'Org1MSP',
    certDir: path.join(CRYPTO_BASE, 'peerOrganizations/org1.example.com/users/Admin@org1.example.com/msp/signcerts'),
    keyDir: path.join(CRYPTO_BASE, 'peerOrganizations/org1.example.com/users/Admin@org1.example.com/msp/keystore'),
    peerEndpoint: process.env.PEER_ORG1_ENDPOINT || 'localhost:7051',
    peerName: 'peer0.org1.example.com',
    tlsCertPath: path.join(CRYPTO_BASE, 'peerOrganizations/org1.example.com/peers/peer0.org1.example.com/tls/ca.crt'),
  },
  provider: {
    mspId: 'Org2MSP',
    certDir: path.join(CRYPTO_BASE, 'peerOrganizations/org2.example.com/users/Admin@org2.example.com/msp/signcerts'),
    keyDir: path.join(CRYPTO_BASE, 'peerOrganizations/org2.example.com/users/Admin@org2.example.com/msp/keystore'),
    peerEndpoint: process.env.PEER_ORG2_ENDPOINT || 'localhost:9051',
    peerName: 'peer0.org2.example.com',
    tlsCertPath: path.join(CRYPTO_BASE, 'peerOrganizations/org2.example.com/peers/peer0.org2.example.com/tls/ca.crt'),
  },
  buyer: {
    mspId: 'Org3MSP',
    certDir: path.join(CRYPTO_BASE, 'peerOrganizations/org3.example.com/users/Admin@org3.example.com/msp/signcerts'),
    keyDir: path.join(CRYPTO_BASE, 'peerOrganizations/org3.example.com/users/Admin@org3.example.com/msp/keystore'),
    peerEndpoint: process.env.PEER_ORG3_ENDPOINT || 'localhost:11051',
    peerName: 'peer0.org3.example.com',
    tlsCertPath: path.join(CRYPTO_BASE, 'peerOrganizations/org3.example.com/peers/peer0.org3.example.com/tls/ca.crt'),
  },
};

/**
 * Tạo gRPC client với TLS
 */
function newGrpcConnection(config: OrgConfig): grpc.Client {
  const tlsRootCert = fs.readFileSync(config.tlsCertPath);
  const tlsCredentials = grpc.credentials.createSsl(tlsRootCert);
  return new grpc.Client(config.peerEndpoint, tlsCredentials, {
    'grpc.ssl_target_name_override': config.peerName,
    'grpc.max_receive_message_length': -1,
    'grpc.max_send_message_length': -1,
  });
}

/**
 * Tạo Identity từ cert file (tìm file đầu tiên trong certDir)
 */
function newIdentity(config: OrgConfig): Identity {
  const certFiles = fs.readdirSync(config.certDir);
  if (certFiles.length === 0) {
    throw new Error(`Không tìm thấy certificate trong ${config.certDir}`);
  }
  const certPem = fs.readFileSync(path.join(config.certDir, certFiles[0])).toString();
  return {
    mspId: config.mspId,
    credentials: Buffer.from(certPem),
  };
}

/**
 * Tạo Signer từ private key file
 */
function newSigner(config: OrgConfig): Signer {
  const keyFiles = fs.readdirSync(config.keyDir);
  if (keyFiles.length === 0) {
    throw new Error(`Không tìm thấy private key trong ${config.keyDir}`);
  }
  const keyPem = fs.readFileSync(path.join(config.keyDir, keyFiles[0])).toString();
  const privateKey = crypto.createPrivateKey(keyPem);
  return signers.newPrivateKeySigner(privateKey);
}

/**
 * getFabricGateway — factory function chính
 * Trả về { gateway, contract } — gọi gateway.close() sau khi dùng xong
 */
export async function getFabricGateway(role: Role): Promise<{ gateway: Gateway; contract: Contract }> {
  const config = ORG_CONFIG[role];

  const client = newGrpcConnection(config);

  const gateway = connect({
    client,
    identity: newIdentity(config),
    signer: newSigner(config),
    evaluateOptions: () => ({ deadline: Date.now() + 30_000 }),
    endorseOptions: () => ({ deadline: Date.now() + 45_000 }),
    submitOptions: () => ({ deadline: Date.now() + 30_000 }),
    commitStatusOptions: () => ({ deadline: Date.now() + 120_000 }),
  });

  const network = gateway.getNetwork(process.env.FABRIC_CHANNEL || 'pppchannel');
  const contract = network.getContract(process.env.FABRIC_CHAINCODE || 'marketplace');

  return { gateway, contract };
}

/**
 * withContract — wrapper để tự động đóng gateway
 * Dùng: await withContract('buyer', async (contract) => { ... })
 */
export async function withContract<T>(
  role: Role,
  fn: (contract: Contract) => Promise<T>,
): Promise<T> {
  const { gateway, contract } = await getFabricGateway(role);
  try {
    return await fn(contract);
  } finally {
    gateway.close();
  }
}

/**
 * getRoleFromRequest — lấy role từ cookie/header (mock login)
 * Header: x-role: regulator | provider | buyer
 * Cookie: role=buyer
 */
export function getRoleFromRequest(req: { headers: Record<string, string | string[] | undefined>; cookies?: Partial<Record<string, string>> }): Role {
  const headerRole = req.headers['x-role'];
  const cookieRole = req.cookies?.role;
  const role = (headerRole as string) || cookieRole || 'buyer';

  if (!['regulator', 'provider', 'buyer'].includes(role)) {
    return 'buyer';
  }
  return role as Role;
}
