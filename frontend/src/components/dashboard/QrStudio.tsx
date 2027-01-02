import { useEffect, useMemo, useRef, useState } from 'react';
import QRCodeStyling from 'qr-code-styling';
import type { Options } from 'qr-code-styling';
import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';
import {
  Camera,
  Check,
  Copy,
  Download,
  FileImage,
  FileText,
  Loader2,
  Printer,
  QrCode,
  RotateCcw,
  Save,
  Undo2,
} from 'lucide-react';
import { assetUrl } from '../../api/client';
import { useAuth } from '../../context/AuthContext';

type ExportKind = 'png' | 'svg' | 'pdf' | null;
type PrintTemplateId = 'dark-luxe' | 'split-curve' | 'forest-gold';

interface TemplatePreset {
  id: PrintTemplateId;
  name: string;
  bgColor: string;
  accentColor: string;
  textColor: string;
}

const PRINT_TEMPLATES: TemplatePreset[] = [
  {
    id: 'dark-luxe',
    name: 'Dark Luxe',
    bgColor: '#161719',
    accentColor: '#EA580C',
    textColor: '#F5E6D3',
  },
  {
    id: 'split-curve',
    name: 'Split Curve',
    bgColor: '#FAF7F2',
    accentColor: '#EA580C',
    textColor: '#161719',
  },
  {
    id: 'forest-gold',
    name: 'Forest Gold',
    bgColor: '#1B3B2B',
    accentColor: '#D4AF6A',
    textColor: '#FDF8EE',
  },
];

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

interface QrDesignState {
  templateId: PrintTemplateId;
  bgColor: string;
  accentColor: string;
  textColor: string;
  showLogo: boolean;
}

const DEFAULT_DESIGN: QrDesignState = {
  templateId: 'dark-luxe',
  bgColor: '#161719',
  accentColor: '#EA580C',
  textColor: '#F5E6D3',
  showLogo: true,
};

function loadSavedDesign(slug: string): QrDesignState {
  if (typeof window === 'undefined' || !slug) return DEFAULT_DESIGN;
  try {
    const raw = window.localStorage.getItem(`qr_studio_design_${slug}`);
    if (!raw) return DEFAULT_DESIGN;
    const parsed = JSON.parse(raw) as Partial<QrDesignState>;
    const validTemplate = PRINT_TEMPLATES.some((t) => t.id === parsed.templateId);
    return {
      templateId: validTemplate ? (parsed.templateId as PrintTemplateId) : DEFAULT_DESIGN.templateId,
      bgColor: typeof parsed.bgColor === 'string' ? parsed.bgColor : DEFAULT_DESIGN.bgColor,
      accentColor: typeof parsed.accentColor === 'string' ? parsed.accentColor : DEFAULT_DESIGN.accentColor,
      textColor: typeof parsed.textColor === 'string' ? parsed.textColor : DEFAULT_DESIGN.textColor,
      showLogo: typeof parsed.showLogo === 'boolean' ? parsed.showLogo : DEFAULT_DESIGN.showLogo,
    };
  } catch {
    return DEFAULT_DESIGN;
  }
}

export default function QrStudio() {
  const { restaurant } = useAuth();
  const containerRef = useRef<HTMLDivElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);

  const slug = restaurant?.slug ?? '';
  const logo = restaurant?.logo_url ? assetUrl(restaurant.logo_url) : '';
  const tagline = restaurant?.tagline || 'FRESH · AUTHENTIC · LOCAL';

  const [table, setTable] = useState('');
  const [savedDesign, setSavedDesign] = useState<QrDesignState>(DEFAULT_DESIGN);
  const [design, setDesign] = useState<QrDesignState>(DEFAULT_DESIGN);
  const [savedNotice, setSavedNotice] = useState(false);
  const [exporting, setExporting] = useState<ExportKind>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!slug) return;
    const loaded = loadSavedDesign(slug);
    setSavedDesign(loaded);
    setDesign(loaded);
  }, [slug]);

  const { templateId, bgColor, accentColor, textColor, showLogo } = design;
  const hasChanges =
    design.templateId !== savedDesign.templateId ||
    design.bgColor !== savedDesign.bgColor ||
    design.accentColor !== savedDesign.accentColor ||
    design.textColor !== savedDesign.textColor ||
    design.showLogo !== savedDesign.showLogo;

  const setShowLogo = (updater: (value: boolean) => boolean) =>
    setDesign((prev) => ({ ...prev, showLogo: updater(prev.showLogo) }));
  const setBgColor = (value: string) => setDesign((prev) => ({ ...prev, bgColor: value }));
  const setAccentColor = (value: string) => setDesign((prev) => ({ ...prev, accentColor: value }));
  const setTextColor = (value: string) => setDesign((prev) => ({ ...prev, textColor: value }));

  const menuUrl = useMemo(() => {
    const origin = typeof window !== 'undefined' ? window.location.origin : '';
    const base = `${origin}/r/${slug}`;
    return table.trim() ? `${base}?table=${encodeURIComponent(table.trim())}` : base;
  }, [slug, table]);

  const qrDotColor = templateId === 'forest-gold' ? '#1B3B2B' : '#161719';

  const buildOptions = (size: number): Partial<Options> => ({
    width: size,
    height: size,
    data: menuUrl,
    margin: Math.round(size * 0.02),
    image: showLogo && logo ? logo : undefined,
    imageOptions: {
      crossOrigin: 'anonymous',
      margin: 4,
      imageSize: 0.36,
      hideBackgroundDots: true,
    },
    dotsOptions: { color: qrDotColor, type: 'rounded' },
    cornersSquareOptions: {
      color: templateId === 'forest-gold' ? accentColor : qrDotColor,
      type: 'extra-rounded',
    },
    cornersDotOptions: {
      color: templateId === 'forest-gold' ? accentColor : qrDotColor,
      type: 'dot',
    },
    backgroundOptions: { color: '#ffffff' },
    qrOptions: { errorCorrectionLevel: 'H' },
  });

  useEffect(() => {
    if (!containerRef.current || !slug) return;
    containerRef.current.innerHTML = '';
    const qr = new QRCodeStyling(buildOptions(196));
    qr.append(containerRef.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [menuUrl, showLogo, logo, templateId, accentColor, slug]);

  function selectTemplate(preset: TemplatePreset) {
    setDesign((prev) => ({
      ...prev,
      templateId: preset.id,
      bgColor: preset.bgColor,
      accentColor: preset.accentColor,
      textColor: preset.textColor,
    }));
  }

  function resetTemplateColors() {
    const preset = PRINT_TEMPLATES.find((t) => t.id === templateId) ?? PRINT_TEMPLATES[0];
    setDesign((prev) => ({
      ...prev,
      bgColor: preset.bgColor,
      accentColor: preset.accentColor,
      textColor: preset.textColor,
    }));
  }

  function handleSaveDesign() {
    if (!slug) return;
    window.localStorage.setItem(`qr_studio_design_${slug}`, JSON.stringify(design));
    setSavedDesign(design);
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 1800);
  }

  function handleRevertDesign() {
    setDesign(savedDesign);
  }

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
      const qr = new QRCodeStyling(buildOptions(1024));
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
    if (!cardRef.current) return;
    setExporting('pdf');
    try {
      const canvas = await html2canvas(cardRef.current, {
        scale: 3,
        useCORS: true,
        backgroundColor: null,
      });
      const imgData = canvas.toDataURL('image/png');

      const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
      const cardW = 90;
      const cardH = (canvas.height / canvas.width) * cardW;
      const gapX = 10;
      const gapY = 10;
      const startX = (210 - (cardW * 2 + gapX)) / 2;
      const startY = Math.max(8, (297 - (cardH * 2 + gapY)) / 2);

      for (let row = 0; row < 2; row += 1) {
        for (let col = 0; col < 2; col += 1) {
          const x = startX + col * (cardW + gapX);
          const y = startY + row * (cardH + gapY);
          pdf.addImage(imgData, 'PNG', x, y, cardW, cardH);
          pdf.setDrawColor(203, 213, 225);
          pdf.setLineDashPattern([1.5, 1.5], 0);
          pdf.rect(x, y, cardW, cardH);
          pdf.setLineDashPattern([], 0);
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

  const StoreBadges = ({ light = false }: { light?: boolean }) => (
    <div className="mt-2.5 flex items-center justify-center gap-2">
      <span
        className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-left ${
          light
            ? 'border-slate-800/30 bg-white text-slate-900'
            : 'border-white/25 bg-black text-white'
        }`}
      >
        <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0 fill-current" aria-hidden="true">
          <path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.81-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M15.96 6.32c.68-.83 1.14-1.99 1.01-3.15-.98.04-2.17.65-2.87 1.48-.63.73-1.18 1.91-1.03 3.04 1.09.08 2.21-.55 2.89-1.37" />
        </svg>
        <span className="leading-tight">
          <span className="block text-[6px] font-medium uppercase tracking-wide opacity-80">
            Download on the
          </span>
          <span className="block text-[10px] font-bold">App Store</span>
        </span>
      </span>

      <span
        className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-left ${
          light
            ? 'border-slate-800/30 bg-white text-slate-900'
            : 'border-white/25 bg-black text-white'
        }`}
      >
        <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" aria-hidden="true">
          <path fill="#00D2FF" d="M3.6 2.3c-.2.2-.3.6-.3 1.1v17.2c0 .5.1.9.3 1.1l.1.1 9.6-9.6v-.2L3.7 2.2l-.1.1z" />
          <path fill="#FFD500" d="M16.5 15.4l-3.2-3.2v-.2l3.2-3.2.1.1 3.8 2.1c1.1.6 1.1 1.6 0 2.2l-3.8 2.1-.1.1z" />
          <path fill="#FF3A44" d="M16.6 15.3L13.3 12 3.6 21.7c.4.4 1 .4 1.7 0l11.3-6.4z" />
          <path fill="#00F076" d="M16.6 8.7L5.3 2.3c-.7-.4-1.3-.4-1.7 0L13.3 12l3.3-3.3z" />
        </svg>
        <span className="leading-tight">
          <span className="block text-[6px] font-medium uppercase tracking-wide opacity-80">
            GET IT ON
          </span>
          <span className="block text-[10px] font-bold">Google Play</span>
        </span>
      </span>
    </div>
  );

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white">QR Studio</h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Choose a table-tent template, customize colors on the side, and save when ready.
          </p>
        </div>
        <div className="flex items-center gap-2">
          {hasChanges ? (
            <button
              type="button"
              onClick={handleRevertDesign}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              <Undo2 size={14} /> Revert
            </button>
          ) : null}
          <button
            type="button"
            onClick={handleSaveDesign}
            disabled={!hasChanges && !savedNotice}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#FF5722] px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-[#E64A19] disabled:opacity-50"
          >
            {savedNotice ? <Check size={14} /> : <Save size={14} />}
            {savedNotice ? 'Saved' : 'Save design'}
          </button>
        </div>
      </div>

      <div className="mt-5 grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_390px]">
        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 lg:sticky lg:top-20">
          <div className="flex flex-col items-center">
            {/* Live Printable Table Tent Card */}
            <div
              ref={cardRef}
              className="relative w-full max-w-[330px] overflow-hidden rounded-xl shadow-lg"
              style={{ backgroundColor: bgColor, color: textColor }}
            >
              {templateId === 'dark-luxe' ? (
                <>
                  <div className="h-1.5 w-full" style={{ backgroundColor: accentColor }} />
                  <div className="px-5 pb-4 pt-5 text-center">
                    {logo ? (
                      <img
                        src={logo}
                        alt={restaurant.name}
                        crossOrigin="anonymous"
                        className="mx-auto h-14 w-14 rounded-full border-2 object-cover"
                        style={{ borderColor: accentColor }}
                      />
                    ) : (
                      <div
                        className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border-2 text-lg font-black"
                        style={{ borderColor: accentColor, color: accentColor }}
                      >
                        {restaurant.name.charAt(0)}
                      </div>
                    )}

                    <h2 className="mt-2.5 text-base font-extrabold uppercase tracking-wider">
                      {restaurant.name}
                    </h2>
                    <p className="mt-0.5 text-[9.5px] uppercase tracking-[0.16em] opacity-75">
                      {tagline}
                    </p>

                    {table.trim() ? (
                      <span
                        className="mt-2 inline-block rounded-full px-3 py-0.5 text-[10px] font-bold uppercase text-white"
                        style={{ backgroundColor: accentColor }}
                      >
                        Table {table.trim()}
                      </span>
                    ) : null}

                    <div className="my-3 h-px w-full bg-white/10" />

                    <p className="text-base font-black uppercase tracking-wide">
                      <span style={{ color: accentColor }}>SCAN TO VIEW </span>
                      <span>MENU</span>
                    </p>
                    <p className="mt-1 inline-flex items-center gap-1 text-[9.5px] uppercase tracking-wider opacity-80">
                      <Camera size={11} /> Scan with your phone camera
                    </p>

                    <div
                      className="mx-auto mt-3 inline-block rounded-2xl border-2 bg-white p-2.5 shadow-md"
                      style={{ borderColor: accentColor }}
                    >
                      <div ref={containerRef} className="flex h-[196px] w-[196px] items-center justify-center" />
                    </div>

                    <p className="mt-3 text-[10.5px] opacity-80">
                      Browse our full menu, prices &amp; daily specials
                    </p>
                  </div>

                  <div className="border-t border-white/10 bg-black/30 px-4 py-3 text-center">
                    <div className="flex items-center justify-center gap-1.5">
                      <img
                        src="/cibet-logo.png"
                        alt="Cibet Delivery"
                        className="h-4 w-4 rounded object-cover"
                      />
                      <p
                        className="text-[10.5px] font-extrabold uppercase tracking-wider"
                        style={{ color: accentColor }}
                      >
                        Powered by Cibet Delivery
                      </p>
                    </div>
                    <p className="mt-0.5 text-[9.5px] opacity-75">
                      Order delivery anytime on our mobile app
                    </p>
                    <StoreBadges />
                  </div>
                </>
              ) : null}

              {templateId === 'split-curve' ? (
                <div className="relative flex flex-col">
                  <div className="px-5 pb-12 pt-5 text-center">
                    {logo ? (
                      <img
                        src={logo}
                        alt={restaurant.name}
                        crossOrigin="anonymous"
                        className="mx-auto h-14 w-14 rounded-full border border-stone-200 bg-white object-cover shadow-sm"
                      />
                    ) : (
                      <div
                        className="mx-auto flex h-14 w-14 items-center justify-center rounded-full text-lg font-black text-white"
                        style={{ backgroundColor: accentColor }}
                      >
                        {restaurant.name.charAt(0)}
                      </div>
                    )}
                    <h2 className="mt-2 text-base font-extrabold uppercase tracking-wider">
                      {restaurant.name}
                    </h2>
                    <p className="mt-0.5 text-[9.5px] uppercase tracking-[0.14em] opacity-70">
                      {tagline}
                    </p>
                    {table.trim() ? (
                      <span
                        className="mt-2 inline-block rounded-full px-3 py-0.5 text-[10px] font-bold uppercase text-white"
                        style={{ backgroundColor: accentColor }}
                      >
                        Table {table.trim()}
                      </span>
                    ) : null}
                    <p className="mt-3 text-base font-black uppercase tracking-wide">
                      SCAN TO VIEW MENU
                    </p>
                  </div>

                  {/* Curved dark bottom section */}
                  <div className="relative rounded-t-[40px] bg-[#161719] px-5 pb-4 pt-2 text-center text-white">
                    <div
                      className="mx-auto -mt-12 inline-block rounded-2xl border-2 bg-white p-2.5 shadow-xl"
                      style={{ borderColor: accentColor }}
                    >
                      <div ref={containerRef} className="flex h-[196px] w-[196px] items-center justify-center" />
                      <p className="mt-1.5 inline-flex items-center gap-1 text-[9px] font-bold uppercase tracking-wider text-slate-800">
                        <Camera size={10} /> Scan with your phone camera
                      </p>
                    </div>

                    <div className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-white px-3.5 py-1">
                      <img
                        src="/cibet-logo.png"
                        alt="Cibet Delivery"
                        className="h-4 w-4 rounded object-cover"
                      />
                      <span
                        className="text-[10px] font-extrabold uppercase tracking-wider"
                        style={{ color: accentColor }}
                      >
                        Powered by Cibet Delivery
                      </span>
                    </div>
                    <p className="mt-1.5 text-[9.5px] text-slate-300">
                      Order delivery anytime on our mobile app
                    </p>
                    <StoreBadges />
                  </div>
                </div>
              ) : null}

              {templateId === 'forest-gold' ? (
                <>
                  <div className="px-5 pb-4 pt-5 text-center">
                    {logo ? (
                      <img
                        src={logo}
                        alt={restaurant.name}
                        crossOrigin="anonymous"
                        className="mx-auto h-14 w-14 rounded-full border-2 object-cover"
                        style={{ borderColor: accentColor }}
                      />
                    ) : (
                      <div
                        className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border-2 text-lg font-black"
                        style={{ borderColor: accentColor, color: accentColor }}
                      >
                        {restaurant.name.charAt(0)}
                      </div>
                    )}

                    <h2
                      className="mt-2.5 font-serif text-lg font-bold uppercase tracking-wider"
                      style={{ color: accentColor }}
                    >
                      {restaurant.name}
                    </h2>
                    <p className="mt-0.5 text-[9.5px] uppercase tracking-[0.16em] opacity-80">
                      {tagline}
                    </p>
                    {table.trim() ? (
                      <span
                        className="mt-2 inline-block rounded-full border px-3 py-0.5 text-[10px] font-bold uppercase"
                        style={{ borderColor: accentColor, color: accentColor }}
                      >
                        Table {table.trim()}
                      </span>
                    ) : null}

                    <p className="mt-3 font-serif text-base font-bold uppercase tracking-wide">
                      SCAN TO VIEW <span style={{ color: accentColor }}>MENU</span>
                    </p>
                    <p className="mt-1 inline-flex items-center gap-1 text-[9.5px] uppercase tracking-wider opacity-85">
                      <Camera size={11} style={{ color: accentColor }} /> Scan with your phone camera
                    </p>

                    <div
                      className="mx-auto mt-3 inline-block rounded-2xl border-2 bg-white p-2.5 shadow-md"
                      style={{ borderColor: accentColor }}
                    >
                      <div ref={containerRef} className="flex h-[196px] w-[196px] items-center justify-center" />
                    </div>

                    <p className="mt-3 font-serif text-[11px] italic opacity-90">
                      View our full menu, pricing &amp; daily specials
                    </p>
                  </div>

                  <div className="bg-[#FDF8EE] px-4 py-3 text-center text-slate-800">
                    <div className="flex items-center justify-center gap-1.5">
                      <img
                        src="/cibet-logo.png"
                        alt="Cibet Delivery"
                        className="h-4 w-4 rounded object-cover"
                      />
                      <p className="text-[10.5px] font-extrabold uppercase tracking-wider text-[#EA580C]">
                        Powered by Cibet Delivery
                      </p>
                    </div>
                    <p className="mt-0.5 text-[9.5px] text-slate-600">
                      Order delivery anytime on our mobile app
                    </p>
                    <StoreBadges light />
                  </div>
                </>
              ) : null}
            </div>

            <div className="mt-4 flex w-full max-w-sm items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 dark:border-slate-700 dark:bg-slate-800">
              <QrCode size={14} className="shrink-0 text-slate-400" />
              <span className="flex-1 truncate text-xs text-slate-600 dark:text-slate-300">{menuUrl}</span>
              <button
                type="button"
                onClick={copyLink}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#FF5722] hover:underline"
              >
                {copied ? <Check size={13} /> : <Copy size={13} />}
                {copied ? 'Copied' : 'Copy'}
              </button>
            </div>
          </div>
        </div>

        <aside className="space-y-4">
          {/* Edit controls card */}
          <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">Customize print</h2>
              {hasChanges ? (
                <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-semibold text-amber-800 dark:bg-amber-950/50 dark:text-amber-300">
                  Unsaved
                </span>
              ) : null}
            </div>

            {/* Template selector */}
            <div className="mt-4">
              <p className="mb-2 text-xs font-semibold text-slate-600 dark:text-slate-300">
                Print Template
              </p>
              <div className="grid grid-cols-3 gap-2">
                {PRINT_TEMPLATES.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => selectTemplate(preset)}
                    className={`rounded-lg border px-2 py-2 text-xs font-semibold transition ${
                      templateId === preset.id
                        ? 'border-[#FF5722] bg-[#FFF3E0] text-[#FF5722] dark:bg-[#FF5722]/15'
                        : 'border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800'
                    }`}
                  >
                    {preset.name}
                  </button>
                ))}
              </div>
            </div>

            {/* Color pickers */}
            <div className="mt-4">
              <div className="mb-2 flex items-center justify-between">
                <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">Colors</p>
                <button
                  type="button"
                  onClick={resetTemplateColors}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500 hover:text-[#FF5722] dark:text-slate-400"
                >
                  <RotateCcw size={11} /> Reset default
                </button>
              </div>
              <div className="space-y-2 rounded-lg border border-slate-200 bg-slate-50 p-3 dark:border-slate-700 dark:bg-slate-800/60">
                <label className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                    Accent
                  </span>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-[11px] uppercase text-slate-400">
                      {accentColor}
                    </span>
                    <input
                      type="color"
                      value={accentColor}
                      onChange={(e) => setAccentColor(e.target.value)}
                      className="h-7 w-9 cursor-pointer rounded border border-slate-200 bg-white p-0.5 dark:border-slate-600 dark:bg-slate-900"
                    />
                  </div>
                </label>
                <label className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                    Card BG
                  </span>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-[11px] uppercase text-slate-400">
                      {bgColor}
                    </span>
                    <input
                      type="color"
                      value={bgColor}
                      onChange={(e) => setBgColor(e.target.value)}
                      className="h-7 w-9 cursor-pointer rounded border border-slate-200 bg-white p-0.5 dark:border-slate-600 dark:bg-slate-900"
                    />
                  </div>
                </label>
                <label className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                    Text
                  </span>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-[11px] uppercase text-slate-400">
                      {textColor}
                    </span>
                    <input
                      type="color"
                      value={textColor}
                      onChange={(e) => setTextColor(e.target.value)}
                      className="h-7 w-9 cursor-pointer rounded border border-slate-200 bg-white p-0.5 dark:border-slate-600 dark:bg-slate-900"
                    />
                  </div>
                </label>
              </div>
            </div>

            <div className="mt-4 space-y-3">
              <label className="block">
                <span className="mb-1.5 block text-xs font-semibold text-slate-600 dark:text-slate-300">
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

              <label className="flex items-center justify-between rounded-lg border border-slate-200 px-3 py-2.5 dark:border-slate-700">
                <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                  Center logo
                </span>
                <button
                  type="button"
                  onClick={() => setShowLogo((value) => !value)}
                  disabled={!logo}
                  className={`relative h-6 w-11 rounded-full transition disabled:opacity-40 ${
                    showLogo && logo ? 'bg-emerald-500' : 'bg-slate-300 dark:bg-slate-700'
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

            <div className="mt-5 grid gap-2">
              <button
                type="button"
                onClick={exportPdf}
                disabled={exporting !== null}
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#FF5722] px-3 py-2.5 text-xs font-semibold text-white hover:bg-[#E64A19] disabled:opacity-60"
              >
                {exporting === 'pdf' ? (
                  <Loader2 size={14} className="animate-spin" />
                ) : (
                  <FileText size={14} />
                )}
                Download Table-tent PDF (A4)
              </button>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={exportPng}
                  disabled={exporting !== null}
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-slate-900 px-3 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-60 dark:bg-slate-800 dark:hover:bg-slate-700"
                >
                  {exporting === 'png' ? (
                    <Loader2 size={14} className="animate-spin" />
                  ) : (
                    <FileImage size={14} />
                  )}
                  PNG (1024px)
                </button>
                <button
                  type="button"
                  onClick={exportSvg}
                  disabled={exporting !== null}
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  {exporting === 'svg' ? (
                    <Loader2 size={14} className="animate-spin" />
                  ) : (
                    <Download size={14} />
                  )}
                  SVG (Vector)
                </button>
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#FFF3E0] text-[#FF5722] dark:bg-[#FF5722]/15">
                <Printer size={16} />
              </div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">Print tips</h2>
            </div>
            <ul className="mt-3 space-y-2 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
              <li>• PNG exports at 1024×1024 – ideal for screens.</li>
              <li>• SVG stays crisp at any size for print shops.</li>
              <li>• PDF packs four table-tent cards on an A4 sheet.</li>
            </ul>
          </div>
        </aside>
      </div>
    </div>
  );
}
