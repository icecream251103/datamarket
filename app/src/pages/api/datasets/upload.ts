// pages/api/datasets/upload.ts
// POST /api/datasets/upload  — Provider (Org2) upload file thực tế lên off-chain storage
// Form fields: file (binary), datasetID (string)
// Returns: { filename, size, mimeType }

import { NextApiRequest, NextApiResponse } from 'next';
import multer, { FileFilterCallback } from 'multer';
import path from 'path';
import fs from 'fs';
import { getRoleFromRequest } from '@/lib/fabric/connect';

export const config = {
  api: { bodyParser: false },
};

// Off-chain storage directory (same as download endpoint)
const OFFCHAIN_DIR = process.env.OFFCHAIN_DATA_DIR
  ? path.resolve(process.cwd(), process.env.OFFCHAIN_DATA_DIR)
  : path.join(process.cwd(), '..', 'offchain-data');

// Tạo thư mục nếu chưa tồn tại
if (!fs.existsSync(OFFCHAIN_DIR)) {
  fs.mkdirSync(OFFCHAIN_DIR, { recursive: true });
}

const ALLOWED_EXTENSIONS = ['.csv', '.json', '.xlsx', '.xls', '.txt'];
const MAX_SIZE_BYTES = 100 * 1024 * 1024; // 100 MB

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, OFFCHAIN_DIR),
  filename: (req, file, cb) => {
    // Lấy datasetID từ query string của URL (?datasetID=...)
    const url = new URL(req.url ?? '/', 'http://localhost');
    const datasetID = url.searchParams.get('datasetID') || 'dataset';
    const ext = path.extname(file.originalname).toLowerCase();
    const base = path.basename(file.originalname, ext)
      .replace(/[^a-zA-Z0-9_\-\.]/g, '_'); // sanitize
    const filename = `${datasetID}_${base}${ext}`;
    cb(null, filename);
  },
});

function fileFilter(_req: unknown, file: Express.Multer.File, cb: FileFilterCallback) {
  const ext = path.extname(file.originalname).toLowerCase();
  if (ALLOWED_EXTENSIONS.includes(ext)) {
    cb(null, true);
  } else {
    cb(new Error(`Loại file không được hỗ trợ: ${ext}. Chỉ chấp nhận: ${ALLOWED_EXTENSIONS.join(', ')}`));
  }
}

const upload = multer({ storage, fileFilter, limits: { fileSize: MAX_SIZE_BYTES } });

function runMiddleware(
  req: NextApiRequest,
  res: NextApiResponse,
  fn: (req: NextApiRequest, res: NextApiResponse, cb: (err: unknown) => void) => void,
): Promise<void> {
  return new Promise((resolve, reject) => {
    fn(req, res, (err: unknown) => {
      if (err) reject(err);
      else resolve();
    });
  });
}

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') return res.status(405).end();

  const role = getRoleFromRequest(req);
  if (role !== 'provider') {
    return res.status(403).json({ error: 'ERR_UNAUTHORIZED: Chỉ Provider mới được upload file' });
  }

  try {
    await runMiddleware(req, res, upload.single('file') as Parameters<typeof runMiddleware>[2]);

    const multerReq = req as NextApiRequest & { file?: Express.Multer.File };
    if (!multerReq.file) {
      return res.status(400).json({ error: 'Không có file được upload' });
    }

    const { filename, size, mimetype } = multerReq.file;

    return res.status(200).json({
      success: true,
      filename,          // tên file đã lưu → dùng làm offchainPath
      size,
      mimeType: mimetype,
    });
  } catch (err: unknown) {
    return res.status(400).json({ error: err instanceof Error ? err.message : String(err) });
  }
}
