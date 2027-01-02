import { useEffect, useMemo, useRef, useState } from 'react';
import QRCodeStyling from 'qr-code-styling';
import type { Options } from 'qr-code-styling';
import { jsPDF } from 'jspdf';
import {
  Check,
  Copy,
  Download,
  FileImage,
  FileText,
  Loader2,
  Printer,
  QrCode,
} from 'lucide-react';
import { assetUrl } from '../../api/client';
import { useAuth } from '../../context/AuthContext';

type ExportKind = 'png' | 'svg' | 'pdf' | null;

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

async function rawToBlob(raw: unknown, fallbackType: string): Promise<Blob> {
  if (!raw) throw new Error('Could not render QR code');
  if (raw instanceof Blob) return raw;
  return new Blob([raw as BlobPart], { type: fallbackType });
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return [15, 23, 42];
  const n = Number.parseInt(clean, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export default function QrStudio() {
  const { restaurant } = useAuth();
  const containerRef = useRef<HTMLDivElement>(null);
  const [table, setTable] = useState('');
  const [showLogo, setShowLogo] = useState(true);
  const [headerColor, setHeaderColor] = useState('#FF5722');
  const [cardBg, setCardBg] = useState('#FFFFFF');
  const [textColor, setTextColor] = useState('#0F172A');
  const [exporting, setExporting] = useState<ExportKind>(null);
  const [copied, setCopied] = useState(false);

  const slug = restaurant?.slug ?? '';
  const accent = restaurant?.accent_color || '#F59E0B';
  const logo = restaurant?.logo_url ? assetUrl(restaurant.logo_url) : '';

  const menuUrl = useMemo(() => {
    const origin = typeof window !== 'undefined' ? window.location.origin : '';
    const base = `${origin}/r/${slug}`;
    return table.trim() ? `${base}?table=${encodeURIComponent(table.trim())}` : base;
  }, [slug, table]);

  const buildOptions = (size: number): Partial<Options> => ({
    width: size,
    height: size,
    data: menuUrl,
    margin: Math.round(size * 0.02),
    image: showLogo && logo ? logo : undefined,
    imageOptions: {
      crossOrigin: 'anonymous',
      margin: 4,
      imageSize: 0.4,
      hideBackgroundDots: true,
    },
    dotsOptions: { color: accent, type: 'rounded' },
    cornersSquareOptions: { color: accent, type: 'extra-rounded' },
    cornersDotOptions: { color: accent, type: 'dot' },
    backgroundOptions: { color: '#ffffff' },
    qrOptions: { errorCorrectionLevel: 'H' },
  });

  useEffect(() => {
    if (!containerRef.current || !slug) return;
    const qr = new QRCodeStyling(buildOptions(280));
    containerRef.current.innerHTML = '';
    qr.append(containerRef.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [menuUrl, accent, showLogo, logo, slug]);

  async function exportPng() {
    setExporting('png');
    try {
      const qr = new QRCodeStyling(buildOptions(1024));
      const raw = await qr.getRawData('png');
      const blob = await rawToBlob(raw, 'image/png');
      triggerDownload(blob, `${slug || 'menu'}-qr.png`);
    } catch (err) {
      window.alert(err instanceof Error ? err.message : 'PNG export failed');
    } finally {
      setExporting(null);
    }
  }

  async function exportSvg() {
    setExporting('svg');
    try {
      const qr = new QRCodeStyling({ ...buildOptions(1024), type: 'svg' });
      const raw = await qr.getRawData('svg');
      const blob = await rawToBlob(raw, 'image/svg+xml');
      triggerDownload(blob, `${slug || 'menu'}-qr.svg`);
    } catch (err) {
      window.alert(err instanceof Error ? err.message : 'SVG export failed');
    } finally {
      setExporting(null);
    }
  }

  async function exportPdf() {
    setExporting('pdf');
    try {
      const qr = new QRCodeStyling(buildOptions(1024));
      const raw = await qr.getRawData('png');
      const blob = await rawToBlob(raw, 'image/png');
      const dataUrl = await blobToDataUrl(blob);

      const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
      const cardW = 90;
      const cardH = 126;
      const gapX = 10;
      const gapY = 10;
      const startX = (210 - (cardW * 2 + gapX)) / 2;
      const startY = (297 - (cardH * 2 + gapY)) / 2;

      for (let row = 0; row < 2; row += 1) {
        for (let col = 0; col < 2; col += 1) {
          const x = startX + col * (cardW + gapX);
          const y = startY + row * (cardH + gapY);

          const [bgR, bgG, bgB] = hexToRgb(cardBg);
          const [hdrR, hdrG, hdrB] = hexToRgb(headerColor);
          const [txtR, txtG, txtB] = hexToRgb(textColor);

          // Card background & dashed cut-out border
          pdf.setFillColor(bgR, bgG, bgB);
          pdf.setDrawColor(203, 213, 225);
          pdf.setLineDashPattern([1.5, 1.5], 0);
          pdf.roundedRect(x, y, cardW, cardH, 4, 4, 'FD');
          pdf.setLineDashPattern([], 0);

          // Top header band
          pdf.setFillColor(hdrR, hdrG, hdrB);
          pdf.roundedRect(x, y, cardW, 20, 4, 4, 'F');
          pdf.rect(x, y + 14, cardW, 6, 'F');

          // Restaurant name in header
          pdf.setTextColor(255, 255, 255);
          pdf.setFont('helvetica', 'bold');
          pdf.setFontSize(12.5);
          pdf.text(restaurant?.name ?? 'Menu', x + cardW / 2, y + 10.5, {
            align: 'center',
            maxWidth: cardW - 10,
          });

          if (table.trim()) {
            pdf.setFont('helvetica', 'bold');
            pdf.setFontSize(8);
            pdf.setTextColor(255, 237, 213);
            pdf.text(`TABLE ${table.trim().toUpperCase()}`, x + cardW / 2, y + 16.5, {
              align: 'center',
            });
          }

          // QR code with subtle frame
          const qrSize = 52;
          const qrX = x + (cardW - qrSize) / 2;
          const qrY = y + 25;
          pdf.setDrawColor(226, 232, 240);
          pdf.roundedRect(qrX - 2, qrY - 2, qrSize + 4, qrSize + 4, 3, 3, 'S');
          pdf.addImage(dataUrl, 'PNG', qrX, qrY, qrSize, qrSize);

          // Call to action
          pdf.setFont('helvetica', 'bold');
          pdf.setFontSize(10.5);
          pdf.setTextColor(txtR, txtG, txtB);
          pdf.text('SCAN TO VIEW MENU', x + cardW / 2, y + 86.5, { align: 'center' });

          pdf.setFont('helvetica', 'normal');
          pdf.setFontSize(7);
          pdf.setTextColor(100, 116, 139);
          pdf.text(menuUrl, x + cardW / 2, y + 91.5, {
            align: 'center',
            maxWidth: cardW - 10,
          });

          // Bottom Cibet Delivery watermark & store badges
          const footerY = y + cardH - 25;
          pdf.setFillColor(255, 243, 224); // #FFF3E0
          pdf.roundedRect(x + 3, footerY, cardW - 6, 22, 3, 3, 'F');

          pdf.setFont('helvetica', 'bold');
          pdf.setFontSize(7.5);
          pdf.setTextColor(255, 87, 34);
          pdf.text('Powered by Cibet Delivery', x + cardW / 2, footerY + 5.5, {
            align: 'center',
          });

          pdf.setFont('helvetica', 'normal');
          pdf.setFontSize(6.5);
          pdf.setTextColor(71, 85, 105);
          pdf.text('Order delivery anytime on our mobile app', x + cardW / 2, footerY + 9.5, {
            align: 'center',
          });

          // App Store & Google Play pill badges
          const badgeW = 30;
          const badgeH = 7.5;
          const badgeY = footerY + 12;
          const appStoreX = x + cardW / 2 - badgeW - 2;
          const playStoreX = x + cardW / 2 + 2;

          // App Store badge
          pdf.setFillColor(15, 23, 42);
          pdf.roundedRect(appStoreX, badgeY, badgeW, badgeH, 1.8, 1.8, 'F');
          pdf.setTextColor(255, 255, 255);
          pdf.setFont('helvetica', 'bold');
          pdf.setFontSize(6.5);
          pdf.text('App Store', appStoreX + badgeW / 2, badgeY + 5, { align: 'center' });

          // Google Play badge
          pdf.setFillColor(15, 23, 42);
          pdf.roundedRect(playStoreX, badgeY, badgeW, badgeH, 1.8, 1.8, 'F');
          pdf.setTextColor(255, 255, 255);
          pdf.setFont('helvetica', 'bold');
          pdf.setFontSize(6.5);
          pdf.text('Google Play', playStoreX + badgeW / 2, badgeY + 5, { align: 'center' });
        }
      }

      pdf.save(`${slug || 'menu'}-table-tent.pdf`);
    } catch (err) {
      window.alert(err instanceof Error ? err.message : 'PDF export failed');
    } finally {
      setExporting(null);
    }
  }

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(menuUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      // ignore
    }
  }

  if (!restaurant) {
    return (
      <div className="flex items-center justify-center rounded-xl border border-slate-200 bg-white py-20 text-sm text-slate-400">
        Loading restaurant…
      </div>
    );
  }

  return (
    <div>
      <div>
        <h1 className="text-xl font-bold text-slate-900 dark:text-white">QR Studio</h1>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Generate a branded QR code for your menu and export print-ready assets.
        </p>
      </div>

      <div className="mt-5 grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex flex-col items-center">
            <div
              className="w-full max-w-[320px] overflow-hidden rounded-2xl border border-dashed border-slate-300 shadow-md"
              style={{ backgroundColor: cardBg }}
            >
              <div className="px-4 py-3 text-center text-white" style={{ backgroundColor: headerColor }}>
                <p className="truncate text-sm font-bold">{restaurant.name}</p>
                {table.trim() ? (
                  <p className="mt-0.5 text-[10px] font-bold uppercase tracking-wider text-orange-100">
                    Table {table.trim()}
                  </p>
                ) : null}
              </div>

              <div className="flex flex-col items-center px-5 pb-4 pt-4">
                <div className="rounded-xl border border-slate-200 bg-white p-2">
                  <div ref={containerRef} className="flex h-[220px] w-[220px] items-center justify-center" />
                </div>
                <p
                  className="mt-3 text-xs font-extrabold tracking-wide"
                  style={{ color: textColor }}
                >
                  SCAN TO VIEW MENU
                </p>
                <p className="mt-0.5 max-w-full truncate text-[10px] text-slate-500">
                  {menuUrl}
                </p>

                <div className="mt-3 w-full rounded-xl bg-[#FFF3E0] px-3 py-2.5 text-center">
                  <p className="text-[11px] font-bold text-[#FF5722]">Powered by Cibet Delivery</p>
                  <p className="text-[9.5px] text-slate-600">
                    Order delivery anytime on our mobile app
                  </p>
                  <div className="mt-2 flex items-center justify-center gap-2">
                    <span className="rounded-md bg-slate-900 px-3 py-1 text-[10px] font-bold text-white">
                      App Store
                    </span>
                    <span className="rounded-md bg-slate-900 px-3 py-1 text-[10px] font-bold text-white">
                      Google Play
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-4 flex w-full max-w-sm items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2">
              <QrCode size={14} className="shrink-0 text-slate-400" />
              <span className="flex-1 truncate text-xs text-slate-600">{menuUrl}</span>
              <button
                type="button"
                onClick={copyLink}
                className="shrink-0 text-slate-400 hover:text-slate-700"
                title="Copy link"
              >
                {copied ? <Check size={15} /> : <Copy size={15} />}
              </button>
            </div>
          </div>

          <div className="mt-6 grid gap-4 border-t border-slate-100 pt-5 sm:grid-cols-2">
            <label className="block">
              <span className="mb-1.5 block text-xs font-semibold text-slate-600">
                Table number (optional)
              </span>
              <input
                value={table}
                onChange={(event) => setTable(event.target.value)}
                className="input"
                placeholder="e.g. 12"
              />
              <span className="mt-1 block text-[10px] text-slate-400">
                Adds <code>?table=…</code> to the QR target.
              </span>
            </label>

            <label className="flex items-center justify-between self-end rounded-lg border border-slate-200 px-3 py-2.5">
              <span className="text-xs font-medium text-slate-600">Center logo</span>
              <button
                type="button"
                onClick={() => setShowLogo((value) => !value)}
                disabled={!logo}
                className={`relative h-6 w-11 rounded-full transition disabled:opacity-40 ${
                  showLogo && logo ? 'bg-emerald-500' : 'bg-slate-300'
                }`}
              >
                <span
                  className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition ${
                    showLogo && logo ? 'left-[22px]' : 'left-0.5'
                  }`}
                />
              </button>
            </label>
          </div>

          <div className="mt-4 grid grid-cols-3 gap-2.5 rounded-lg border border-slate-200 bg-slate-50 p-3 dark:border-slate-700 dark:bg-slate-800/60">
            <label className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">Header</span>
              <input
                type="color"
                value={headerColor}
                onChange={(e) => setHeaderColor(e.target.value)}
                className="h-7 w-9 cursor-pointer rounded border border-slate-200 bg-white p-0.5"
              />
            </label>
            <label className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">Card BG</span>
              <input
                type="color"
                value={cardBg}
                onChange={(e) => setCardBg(e.target.value)}
                className="h-7 w-9 cursor-pointer rounded border border-slate-200 bg-white p-0.5"
              />
            </label>
            <label className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">Text</span>
              <input
                type="color"
                value={textColor}
                onChange={(e) => setTextColor(e.target.value)}
                className="h-7 w-9 cursor-pointer rounded border border-slate-200 bg-white p-0.5"
              />
            </label>
          </div>

          <div className="mt-5 grid gap-2 sm:grid-cols-3">
            <button
              type="button"
              onClick={exportPng}
              disabled={exporting !== null}
              className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-slate-900 px-3 py-2.5 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-60"
            >
              {exporting === 'png' ? (
                <Loader2 size={14} className="animate-spin" />
              ) : (
                <FileImage size={14} />
              )}
              PNG 1024²
            </button>
            <button
              type="button"
              onClick={exportSvg}
              disabled={exporting !== null}
              className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60"
            >
              {exporting === 'svg' ? (
                <Loader2 size={14} className="animate-spin" />
              ) : (
                <Download size={14} />
              )}
              SVG
            </button>
            <button
              type="button"
              onClick={exportPdf}
              disabled={exporting !== null}
              className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60"
            >
              {exporting === 'pdf' ? (
                <Loader2 size={14} className="animate-spin" />
              ) : (
                <FileText size={14} />
              )}
              Tent / Sticker PDF
            </button>
          </div>
        </div>

        <div className="space-y-4">
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <div className="flex items-center gap-2">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-amber-50 text-amber-600">
                <Printer size={17} />
              </div>
              <h2 className="text-sm font-bold text-slate-800">Print tips</h2>
            </div>
            <ul className="mt-3 space-y-2 text-xs leading-relaxed text-slate-500">
              <li>• PNG exports at 1024×1024 – ideal for Instagram and screens.</li>
              <li>• SVG stays crisp at any size for professional printing.</li>
              <li>• The PDF packs four table-tent cards on an A4 sheet.</li>
              <li>• Keep a quiet zone around the code and test a scan before printing.</li>
            </ul>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <h2 className="text-sm font-bold text-slate-800">Menu link</h2>
            <p className="mt-1 break-all text-xs text-slate-500">{menuUrl}</p>
            <button
              type="button"
              onClick={copyLink}
              className="mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-slate-100 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-200"
            >
              {copied ? <Check size={14} /> : <Copy size={14} />}
              {copied ? 'Copied!' : 'Copy link'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
