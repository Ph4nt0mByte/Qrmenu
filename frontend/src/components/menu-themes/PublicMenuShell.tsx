import { useMemo, useState, type ReactNode } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Check,
  Copy,
  ExternalLink,
  Flame,
  Leaf,
  Search,
  Star,
  UtensilsCrossed,
  Wifi,
  X,
} from 'lucide-react';
import { assetUrl } from '../../api/client';
import type {
  GroupedCategory,
  Lang,
  MenuItem,
  PublicMenuResponse,
  ThemeId,
} from '../../types';
import {
  LANGUAGES,
  categoryName,
  formatPrice,
  getTheme,
  itemDescription,
  itemName,
  withAlpha,
} from '../../themes/themes';
import MidnightDarkTheme from './MidnightDarkTheme';
import CleanMinimalTheme from './CleanMinimalTheme';
import PhotoGridTheme from './PhotoGridTheme';
import ClassicEditorialTheme from './ClassicEditorialTheme';
import VibrantLocalTheme from './VibrantLocalTheme';

interface ThemeRendererProps {
  themeId: string;
  restaurant: PublicMenuResponse['restaurant'];
  lang: Lang;
  accent: string;
  table?: string | null;
  toolbar: ReactNode;
  filtered: GroupedCategory[];
  onSelectItem: (item: MenuItem) => void;
}

export function ThemeRenderer({ themeId, ...props }: ThemeRendererProps) {
  switch (themeId as ThemeId) {
    case 'clean-minimal':
      return <CleanMinimalTheme {...props} />;
    case 'photo-grid':
      return <PhotoGridTheme {...props} />;
    case 'classic-editorial':
      return <ClassicEditorialTheme {...props} />;
    case 'vibrant-local':
      return <VibrantLocalTheme {...props} />;
    case 'midnight-dark':
    default:
      return <MidnightDarkTheme {...props} />;
  }
}

function isLang(value: string | null): value is Lang {
  return value === 'en' || value === 'am' || value === 'om';
}

function matchesSearch(item: MenuItem, query: string): boolean {
  if (!query) return true;
  const q = query.toLowerCase();
  return [item.name_en, item.name_am, item.name_om, item.description_en, item.description_am, item.description_om]
    .filter(Boolean)
    .some((value) => (value as string).toLowerCase().includes(q));
}

export default function PublicMenuShell({ data }: { data: PublicMenuResponse }) {
  const { restaurant, categories, items } = data;
  const [searchParams, setSearchParams] = useSearchParams();
  const theme = getTheme(restaurant.theme_id);
  const accent = restaurant.accent_color || theme.accent;
  const isDark = theme.id === 'midnight-dark' || theme.id === 'photo-grid';

  const langParam = searchParams.get('lang');
  const lang: Lang = isLang(langParam)
    ? langParam
    : isLang(restaurant.default_lang)
      ? restaurant.default_lang
      : 'en';
  const table = searchParams.get('table');

  const [search, setSearch] = useState('');
  const [activeCategory, setActiveCategory] = useState<string>('all');
  const [fastingOnly, setFastingOnly] = useState(false);
  const [wifiOpen, setWifiOpen] = useState(false);
  const [selectedItem, setSelectedItem] = useState<MenuItem | null>(null);
  const [copied, setCopied] = useState<string | null>(null);

  const filtered = useMemo<GroupedCategory[]>(() => {
    const visibleCategories =
      activeCategory === 'all'
        ? categories
        : categories.filter((category) => category.id === activeCategory);

    return visibleCategories
      .map((category) => ({
        category,
        items: items.filter(
          (item) =>
            item.category_id === category.id &&
            (!fastingOnly || item.is_fasting) &&
            matchesSearch(item, search.trim()),
        ),
      }))
      .filter((group) => group.items.length > 0);
  }, [categories, items, activeCategory, fastingOnly, search]);

  function changeLang(next: Lang) {
    const params = new URLSearchParams(searchParams);
    params.set('lang', next);
    setSearchParams(params, { replace: true });
  }

  async function copyText(text: string, key: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(key);
      window.setTimeout(() => setCopied(null), 1500);
    } catch {
      // clipboard may be unavailable
    }
  }

  const isEditorial = theme.id === 'classic-editorial';
  const pillBase = isEditorial
    ? 'shrink-0 whitespace-nowrap pb-1 text-[11px] font-serif uppercase tracking-wider transition border-b-2'
    : 'shrink-0 whitespace-nowrap rounded-full px-3.5 py-1.5 text-xs font-semibold transition';
  const pillIdle = isEditorial
    ? 'border-transparent text-[#4A3E34] hover:text-[#211812]'
    : isDark
      ? 'bg-white/10 text-slate-300 hover:bg-white/15'
      : 'bg-stone-100 text-stone-600 hover:bg-stone-200';

  const toolbar = (
    <div className="space-y-2.5">
      <div className="flex items-center gap-2">
        <div
          className={`flex flex-1 items-center gap-2 ${
            isEditorial
              ? 'border-b border-[#96643B]/45 bg-transparent px-1 py-1.5 font-serif'
              : `rounded-full px-3 py-2 ${isDark ? 'bg-white/10' : 'bg-stone-100'}`
          }`}
        >
          <Search
            size={15}
            className={isEditorial ? 'text-[#96643B]' : isDark ? 'text-slate-400' : 'text-stone-400'}
          />
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder={isEditorial ? 'Search the menu…' : 'Search dishes…'}
            className={`w-full bg-transparent text-xs outline-none ${
              isEditorial
                ? 'text-[#211812] placeholder:italic placeholder:text-[#4A3E34]/70'
                : isDark
                  ? 'text-white placeholder:text-slate-500'
                  : 'text-stone-700 placeholder:text-stone-400'
            }`}
          />
          {search ? (
            <button type="button" onClick={() => setSearch('')} aria-label="Clear search">
              <X size={14} className={isDark ? 'text-slate-400' : 'text-stone-400'} />
            </button>
          ) : null}
        </div>
        {restaurant.wifi_name || restaurant.wifi_password ? (
          <button
            type="button"
            onClick={() => setWifiOpen(true)}
            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${
              isDark ? 'bg-white/10 text-white' : 'bg-stone-100 text-stone-700'
            }`}
            aria-label="Guest Wi-Fi"
          >
            <Wifi size={15} />
          </button>
        ) : null}
      </div>

      <div className={`no-scrollbar flex items-center overflow-x-auto pb-0.5 ${isEditorial ? 'gap-4' : 'gap-2'}`}>
        <button
          type="button"
          onClick={() => setActiveCategory('all')}
          className={`${pillBase} shrink-0 whitespace-nowrap ${
            activeCategory === 'all'
              ? isEditorial
                ? 'border-[#96643B] font-bold text-[#211812]'
                : 'text-black'
              : pillIdle
          }`}
          style={activeCategory === 'all' && !isEditorial ? { background: accent } : undefined}
        >
          All
        </button>
        {categories.map((category) => (
          <button
            key={category.id}
            type="button"
            onClick={() => setActiveCategory(category.id)}
            className={`${pillBase} shrink-0 whitespace-nowrap ${
              activeCategory === category.id
                ? isEditorial
                  ? 'border-[#96643B] font-bold text-[#211812]'
                  : 'text-black'
                : pillIdle
            }`}
            style={activeCategory === category.id && !isEditorial ? { background: accent } : undefined}
          >
            {categoryName(category, lang)}
          </button>
        ))}
        <button
          type="button"
          onClick={() => setFastingOnly((value) => !value)}
          className={`${pillBase} inline-flex shrink-0 whitespace-nowrap items-center gap-1 ${
            fastingOnly ? 'bg-emerald-500 text-white' : pillIdle
          }`}
        >
          <Leaf size={12} /> የጾም
        </button>
        <span className={`mx-1 h-4 w-px shrink-0 ${isDark ? 'bg-white/15' : 'bg-stone-200'}`} />
        {LANGUAGES.map((language) => (
          <button
            key={language.id}
            type="button"
            onClick={() => changeLang(language.id)}
            className={`shrink-0 rounded-full px-2 py-1 text-[10px] font-bold uppercase ${
              lang === language.id
                ? 'text-black'
                : isDark
                  ? 'text-slate-400'
                  : 'text-stone-400'
            }`}
            style={lang === language.id ? { background: accent } : undefined}
          >
            {language.label}
          </button>
        ))}
      </div>
    </div>
  );

  return (
    <div style={{ backgroundColor: theme.previewBg }}>
      <ThemeRenderer
        themeId={theme.id}
        restaurant={restaurant}
        lang={lang}
        accent={accent}
        table={table}
        toolbar={toolbar}
        filtered={filtered}
        onSelectItem={setSelectedItem}
      />

      <footer
        className={`pb-8 pt-2 text-center text-[11px] font-medium ${
          isDark ? 'text-slate-500' : 'text-stone-500'
        }`}
      >
        Powered by <span className="font-semibold">Cibet Delivery™</span>
      </footer>

      {restaurant.delivery_url ? (
        <div className="pointer-events-none fixed inset-x-0 bottom-0 z-30 flex justify-center p-4 safe-bottom">
          <a
            href={restaurant.delivery_url}
            target="_blank"
            rel="noreferrer"
            className="pointer-events-auto inline-flex w-full max-w-sm items-center justify-center gap-2 rounded-full px-6 py-3.5 text-sm font-bold text-black shadow-2xl transition active:scale-[0.99]"
            style={{ background: accent }}
          >
            <UtensilsCrossed size={17} /> Order Delivery
            <ExternalLink size={14} />
          </a>
        </div>
      ) : null}

      {selectedItem ? (
        <ItemSheet
          item={selectedItem}
          lang={lang}
          accent={accent}
          onClose={() => setSelectedItem(null)}
        />
      ) : null}

      {wifiOpen ? (
        <WifiModal
          name={restaurant.wifi_name}
          password={restaurant.wifi_password}
          accent={accent}
          copied={copied}
          onCopy={copyText}
          onClose={() => setWifiOpen(false)}
        />
      ) : null}
    </div>
  );
}

function ItemSheet({
  item,
  lang,
  accent,
  onClose,
}: {
  item: MenuItem;
  lang: Lang;
  accent: string;
  onClose: () => void;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center">
      <button
        type="button"
        aria-label="Close"
        onClick={onClose}
        className="absolute inset-0 bg-black/60 backdrop-blur-sm"
      />
      <div className="relative z-10 max-h-[88vh] w-full overflow-y-auto rounded-t-3xl bg-white text-stone-900 animate-slide-up sm:max-w-md sm:rounded-3xl">
        {item.image_url ? (
          <div className="relative">
            <img
              src={assetUrl(item.image_url)}
              alt={item.name_en}
              className="h-56 w-full object-cover sm:rounded-t-3xl"
            />
            <button
              type="button"
              onClick={onClose}
              className="absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-full bg-black/50 text-white"
            >
              <X size={16} />
            </button>
          </div>
        ) : (
          <div className="flex items-center justify-between px-5 pt-5">
            <span className="text-xs font-semibold uppercase tracking-widest text-stone-400">
              Dish
            </span>
            <button type="button" onClick={onClose} className="text-stone-400">
              <X size={20} />
            </button>
          </div>
        )}

        <div className="p-5">
          <div className="flex items-start justify-between gap-3">
            <h2 className="text-xl font-bold">{itemName(item, lang)}</h2>
            <span className="shrink-0 text-lg font-extrabold" style={{ color: accent }}>
              {formatPrice(item.price, item.currency)}
            </span>
          </div>

          {itemDescription(item, lang) ? (
            <p className="mt-2 text-sm leading-relaxed text-stone-500">
              {itemDescription(item, lang)}
            </p>
          ) : null}

          <div className="mt-4 flex flex-wrap items-center gap-2 text-xs">
            {item.is_popular ? (
              <span
                className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 font-semibold text-black"
                style={{ background: withAlpha(accent, 0.9) }}
              >
                <Star size={12} /> Popular
              </span>
            ) : null}
            {item.is_fasting ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-1 font-semibold text-emerald-700">
                <Leaf size={12} /> Fasting
              </span>
            ) : null}
            {item.is_spicy ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-red-100 px-2.5 py-1 font-semibold text-red-600">
                <Flame size={12} /> Spicy
              </span>
            ) : null}
            {!item.is_available ? (
              <span className="rounded-full bg-stone-100 px-2.5 py-1 font-semibold text-stone-500">
                Currently unavailable
              </span>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}

function WifiModal({
  name,
  password,
  accent,
  copied,
  onCopy,
  onClose,
}: {
  name: string | null;
  password: string | null;
  accent: string;
  copied: string | null;
  onCopy: (text: string, key: string) => void;
  onClose: () => void;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center">
      <button
        type="button"
        aria-label="Close"
        onClick={onClose}
        className="absolute inset-0 bg-black/60 backdrop-blur-sm"
      />
      <div className="relative z-10 w-full rounded-t-3xl bg-white p-6 text-stone-900 animate-slide-up sm:max-w-sm sm:rounded-3xl">
        <div className="flex items-center gap-3">
          <div
            className="flex h-10 w-10 items-center justify-center rounded-full"
            style={{ background: withAlpha(accent, 0.18), color: accent }}
          >
            <Wifi size={18} />
          </div>
          <div>
            <h2 className="text-base font-bold">Guest Wi-Fi</h2>
            <p className="text-xs text-stone-500">Stay connected while you eat</p>
          </div>
          <button type="button" onClick={onClose} className="ml-auto text-stone-400">
            <X size={20} />
          </button>
        </div>

        <div className="mt-5 space-y-3">
          {name ? (
            <div className="rounded-xl bg-stone-100 px-4 py-3">
              <p className="text-[10px] font-semibold uppercase tracking-widest text-stone-400">
                Network
              </p>
              <div className="mt-0.5 flex items-center justify-between gap-2">
                <p className="font-mono text-sm text-stone-800">{name}</p>
                <button
                  type="button"
                  onClick={() => onCopy(name, 'name')}
                  className="text-stone-400 hover:text-stone-700"
                  aria-label="Copy network"
                >
                  {copied === 'name' ? <Check size={15} /> : <Copy size={15} />}
                </button>
              </div>
            </div>
          ) : null}
          {password ? (
            <div className="rounded-xl bg-stone-100 px-4 py-3">
              <p className="text-[10px] font-semibold uppercase tracking-widest text-stone-400">
                Password
              </p>
              <div className="mt-0.5 flex items-center justify-between gap-2">
                <p className="font-mono text-sm text-stone-800">{password}</p>
                <button
                  type="button"
                  onClick={() => onCopy(password, 'password')}
                  className="text-stone-400 hover:text-stone-700"
                  aria-label="Copy password"
                >
                  {copied === 'password' ? <Check size={15} /> : <Copy size={15} />}
                </button>
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
