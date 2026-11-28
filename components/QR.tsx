'use client';
import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
export default function QR({ text, size = 220 }: { text: string; size?: number }) {
  const [src, setSrc] = useState('');
  useEffect(() => { QRCode.toDataURL(text, { width: size, margin: 1, color: { dark: '#002b59' } }).then(setSrc); }, [text, size]);
  return src ? <img src={src} width={size} height={size} alt="Código QR" style={{ display: 'block', margin: '8px auto' }} /> : null;
}
