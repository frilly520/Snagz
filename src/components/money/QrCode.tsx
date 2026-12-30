import React, { useEffect, useRef, useState } from 'react';

/**
 * Client-side QR code, generated in the bundle with the @zxing/browser
 * dependency Snagz already ships for barcode scanning. No external QR
 * API, no network call, works offline. Lazy-loaded so the writer code
 * only downloads when a share card is actually opened.
 */
export const QrCode: React.FC<{ value: string; size?: number; label?: string }> = ({
  value,
  size = 176,
  label,
}) => {
  const hostRef = useRef<HTMLDivElement>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setFailed(false);
    (async () => {
      try {
        const { BrowserQRCodeSvgWriter } = await import('@zxing/browser');
        if (cancelled || !hostRef.current) return;
        const writer = new BrowserQRCodeSvgWriter();
        const svg = writer.write(value, size, size);
        svg.setAttribute('width', String(size));
        svg.setAttribute('height', String(size));
        svg.setAttribute('role', 'img');
        svg.setAttribute('aria-label', label || `QR code for ${value}`);
        hostRef.current.replaceChildren(svg);
      } catch {
        if (!cancelled) setFailed(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [value, size, label]);

  if (failed) {
    return (
      <div
        className="flex items-center justify-center rounded-xl bg-white text-slate-700 text-xs font-semibold text-center px-3"
        style={{ width: size, height: size }}
      >
        QR unavailable — use the link below
      </div>
    );
  }
  return (
    <div
      ref={hostRef}
      className="rounded-xl bg-white p-2 leading-none"
      style={{ width: size + 16, height: size + 16 }}
      aria-label={label || `QR code for ${value}`}
    />
  );
};
