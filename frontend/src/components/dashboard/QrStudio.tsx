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

export default function QrStudio() {
  const { restaurant } = useAuth();
  const containerRef = useRef<HTMLDivElement>(null);
  const [table, setTable] = useState('');
  const [showLogo, setShowLogo] = useState(true);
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
      const cardH = 120;
      const gapX = 10;
      const gapY = 12;
      const startX = (210 - (cardW * 2 + gapX)) / 2;
      const startY = (297 - (cardH * 2 + gapY)) / 2;

      for (let row = 0; row < 2; row += 1) {
        for (let col = 0; col < 2; col += 1) {
          const x = startX + col * (cardW + gapX);
          const y = startY + row * (cardH + gapY);

          pdf.setDrawColor(190, 190, 190);
          pdf.setLineDashPattern([1.5, 1.5], 0);
          pdf.roundedRect(x, y, cardW, cardH, 4, 4);

          pdf.setTextColor(20, 20, 20);
          pdf.setFont('helvetica', 'bold');
          pdf.setFontSize(14);
          pdf.text(restaurant?.name ?? 'Menu', x + cardW / 2, y + 13, {
            align: 'center',
            maxWidth: cardW - 12,
          });

          const qrSize = 52;
          pdf.addImage(dataUrl, 'PNG', x + (cardW - qrSize) / 2, y + 20, qrSize, qrSize);

          pdf.setFont('helvetica', 'normal');
          pdf.setFontSize(11);
          pdf.setTextColor(60, 60, 60);
          pdf.text('Scan for menu', x + cardW / 2, y + 82, { align: 'center' });

          if (table.trim()) {
            pdf.setFont('helvetica', 'bold');
            pdf.setFontSize(10);
            pdf.setTextColor(20, 20, 20);
            pdf.text(`Table ${table.trim()}`, x + cardW / 2, y + 90, { align: 'center' });
          }

          pdf.setFont('helvetica', 'normal');
          pdf.setFontSize(7.5);
          pdf.setTextColor(130, 130, 130);
          pdf.text(menuUrl, x + cardW / 2, y + cardH - 8, {
            align: 'center',
            maxWidth: cardW - 12,
          });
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
        <h1 className="text-xl font-bold text-slate-900">QR Studio</h1>
        <p className="text-xs text-slate-500">
          Generate a branded QR code for your menu and export print-ready assets.
        </p>
      </div>

      <div className="mt-5 grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex flex-col items-center">
            <div className="rounded-2xl border border-slate-100 bg-white p-4 shadow-sm">
              <div ref={containerRef} className="flex h-[280px] w-[280px] items-center justify-center" />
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
