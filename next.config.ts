import { networkInterfaces } from 'node:os';
import type { NextConfig } from 'next';

const isDevelopment = process.env.NODE_ENV === 'development';

const config: NextConfig = {
  // збірка — це готові файли в out/, які роздає Cloudflare; сервер Next.js не потрібен
  output: isDevelopment ? undefined : 'export',
  // *.dev.ts існують лише під час `pnpm dev` і не потрапляють у збірку
  pageExtensions: isDevelopment ? ['tsx', 'ts', 'dev.ts'] : ['tsx', 'ts'],
  // дозволяє відкрити `pnpm dev` з iPad та iPhone за адресою цього комп'ютера
  allowedDevOrigins: Object.values(networkInterfaces())
    .flatMap((addresses) => addresses ?? [])
    .filter(({ family, internal }) => family === 'IPv4' && !internal)
    .map(({ address }) => address),
};

export default config;
