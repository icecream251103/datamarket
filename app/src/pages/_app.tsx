/**
 * _app.tsx — Next.js App wrapper
 * Import global CSS (Tailwind) tại đây
 */
import '@/styles/globals.css';
import type { AppProps } from 'next/app';

export default function App({ Component, pageProps }: AppProps) {
  return <Component {...pageProps} />;
}
