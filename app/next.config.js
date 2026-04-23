/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Cho phép dùng Node.js modules (fabric-gateway) trong API routes
  // nhưng KHÔNG bundle chúng cho client-side
  experimental: {
    serverComponentsExternalPackages: ['@hyperledger/fabric-gateway', '@grpc/grpc-js'],
  },
  webpack: (config, { isServer }) => {
    if (!isServer) {
      // Tránh bundle Node.js modules vào client
      config.resolve.fallback = {
        ...config.resolve.fallback,
        fs: false,
        net: false,
        tls: false,
        crypto: false,
        path: false,
        os: false,
        stream: false,
        http: false,
        https: false,
        zlib: false,
        child_process: false,
      };
    }
    return config;
  },
};

module.exports = nextConfig;
