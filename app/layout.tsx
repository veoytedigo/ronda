import './globals.css';
import type { Metadata, Viewport } from 'next';

export const metadata: Metadata = { title: 'Ronda de Vinculación PICyM', description: 'Conectando al sector cooperativo y mutual' };
export const viewport: Viewport = { width: 'device-width', initialScale: 1, themeColor: '#0b5d4b' };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="es"><body>{children}</body></html>;
}
