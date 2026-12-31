import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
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
  Category,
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
  readableText,
  withAlpha,
} from '../../themes/themes';
import MidnightDarkTheme from './MidnightDarkTheme';
import CleanMinimalTheme from './CleanMinimalTheme';
import PhotoGridTheme from './PhotoGridTheme';
import ClassicEditorialTheme from './ClassicEditorialTheme';
import VibrantLocalTheme from './VibrantLocalTheme';
import EmberGrillTheme from './EmberGrillTheme';
import CafeSerifTheme from './CafeSerifTheme';
import TerracottaTheme from './TerracottaTheme';
import NightBiteTheme from './NightBiteTheme';
import EmeraldGoldTheme from './EmeraldGoldTheme';
import WarmBistroTheme from './WarmBistroTheme';
import AmberNoirTheme from './AmberNoirTheme';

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
    case 'ember-grill':
      return <EmberGrillTheme {...props} />;
    case 'cafe-serif':
      return <CafeSerifTheme {...props} />;
    case 'terracotta':
      return <TerracottaTheme {...props} />;
    case 'night-bite':
      return <NightBiteTheme {...props} />;
    case 'emerald-gold':
      return <EmeraldGoldTheme {...props} />;
    case 'warm-bistro':
      return <WarmBistroTheme {...props} />;
    case 'amber-noir':
      return <AmberNoirTheme {...props} />;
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

function hasText(value: string | null | undefined): boolean {
  return typeof value === 'string' && value.trim().length > 0;
}

/**
 * Only offer a language when the merchant actually entered content for it.
 * English is always available because `name_en` is required.
 */
function getAvailableLanguages(categories: Category[], items: MenuItem[]): Lang[] {
  const available: Lang[] = ['en'];

  const categoryHas = (lang: 'am' | 'om') =>
    categories.some((category) =>
      hasText(lang === 'am' ? category.name_am : category.name_om),
    );
  const itemHas = (lang: 'am' | 'om') =>
    items.some(
      (item) =>
        hasText(lang === 'am' ? item.name_am : item.name_om) ||
        hasText(lang === 'am' ? item.description_am : item.description_om),
    );

  if (categoryHas('am') || itemHas('am')) available.push('am');
  if (categoryHas('om') || itemHas('om')) available.push('om');

  return available;
}

export default function PublicMenuShell({ data }: { data: PublicMenuResponse }) {
  const { restaurant, categories, items } = data;
  const [searchParams, setSearchParams] = useSearchParams();
  const theme = getTheme(restaurant.theme_id);
  const accent = restaurant.accent_color || theme.accent;
  const accentText = readableText(accent);
  const isDark = theme.dark === true;

  const langParam = searchParams.get('lang');
  const languages = useMemo(() => getAvailableLanguages(categories, items), [categories, items]);
  const requestedLang: Lang = isLang(langParam)
    ? langParam
    : isLang(restaurant.default_lang)
      ? restaurant.default_lang
      : 'en';
  const lang: Lang = languages.includes(requestedLang) ? requestedLang : 'en';
  const table = searchParams.get('table');

  const [search, setSearch] = useState('');
  const [activeCategory, setActiveCategory] = useState<string>('all');
  const [fastingOnly, setFastingOnly] = useState(false);
  const [wifiOpen, setWifiOpen] = useState(false);
  const [selectedItem, setSelectedItem] = useState<MenuItem | null>(null);
  const [copied, setCopied] = useState<string | null>(null);

  const filtered = useMemo<GroupedCategory[]>(
    () =>
      categories
        .map((category) => ({
          category,
          items: items.filter(
            (item) =>
              item.category_id === category.id &&
              (!fastingOnly || item.is_fasting) &&
              matchesSearch(item, search.trim()),
          ),
        }))
        .filter((group) => group.items.length > 0),
    [categories, items, fastingOnly, search],
  );

  // Highlight the category that is currently under the sticky header while scrolling.
  useEffect(() => {
    let frame = 0;

    const update = () => {
      frame = 0;
      const sections = Array.from(
        document.querySelectorAll<HTMLElement>('[data-category-section]'),
      );
      if (sections.length === 0) return;

      const sticky = document.querySelector<HTMLElement>('[data-sticky-header]');
      const offset = (sticky?.getBoundingClientRect().bottom ?? 0) + 12;
      const atBottom =
        window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4;

      let current = sections[0].dataset.categorySection ?? 'all';

      if (atBottom) {
        current = sections[sections.length - 1].dataset.categorySection ?? current;
      } else {
        for (const section of sections) {
          const top = section.getBoundingClientRect().top - offset;
          if (top <= 0) {
            current = section.dataset.categorySection ?? current;
          } else {
            break;
          }
        }
        if (window.scrollY < 8) current = 'all';
      }

      setActiveCategory((previous) => (previous === current ? previous : current));
    };

    const onScroll = () => {
      if (!frame) frame = window.requestAnimationFrame(update);
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    update();

    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, [filtered, lang]);

  const selectCategory = useCallback((id: string) => {
    setActiveCategory(id);

    if (id === 'all') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    const target = document.querySelector<HTMLElement>(`[data-category-section="${id}"]`);
    if (!target) return;

    const sticky = document.querySelector<HTMLElement>('[data-sticky-header]');
    const offset = (sticky?.getBoundingClientRect().bottom ?? 0) + 8;
    const top = Math.max(target.getBoundingClientRect().top + window.scrollY - offset, 0);
    window.scrollTo({ top, behavior: 'smooth' });

    window.requestAnimationFrame(() => {
      const pill = document.querySelector<HTMLElement>(`[data-category-pill="${id}"]`);
      const row = pill?.parentElement;
      if (!pill || !row) return;
      const rowRect = row.getBoundingClientRect();
      const pillRect = pill.getBoundingClientRect();
      const delta = pillRect.left + pillRect.width / 2 - (rowRect.left + rowRect.width / 2);
      row.scrollTo({ left: row.scrollLeft + delta, behavior: 'smooth' });
    });
  }, []);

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
  const isCafe = theme.id === 'cafe-serif';
  const isWarm = theme.id === 'warm-bistro';
  const isAmber = theme.id === 'amber-noir';
  const pillBase = isEditorial
    ? 'shrink-0 whitespace-nowrap pb-1 text-[11px] font-serif uppercase tracking-wider transition border-b-2'
    : isCafe
      ? 'shrink-0 whitespace-nowrap border-b-2 border-transparent pb-1 font-serif text-[13px] transition'
      : isWarm
        ? 'shrink-0 whitespace-nowrap rounded-xl border px-3.5 py-1.5 text-xs font-semibold transition'
        : isAmber
          ? 'shrink-0 whitespace-nowrap rounded-full border px-3.5 py-1.5 text-xs font-semibold transition'
          : 'shrink-0 whitespace-nowrap rounded-full px-3.5 py-1.5 text-xs font-semibold transition';
  const pillIdle = isEditorial
    ? 'border-transparent text-[#4A3E34] hover:text-[#211812]'
    : isCafe
      ? 'text-stone-500 hover:text-stone-800'
      : isWarm
        ? 'border-[#F0E2D4] bg-white text-[#5B4636] hover:border-[#E7CDB5] hover:text-[#2A1B12]'
        : isAmber
          ? 'border-white/10 bg-white/[0.03] text-[#D7CCC0] hover:border-white/20 hover:bg-white/[0.07]'
          : isDark
            ? 'bg-white/10 text-slate-300 hover:bg-white/15'
            : 'bg-stone-100 text-stone-600 hover:bg-stone-200';
  const pillActive = isEditorial
    ? 'border-[#96643B] font-bold text-[#211812]'
    : isCafe
      ? 'font-semibold'
      : isWarm || isAmber
        ? 'border-transparent text-black'
        : 'text-black';

  const toolbar = (
    <div
      className={`mx-auto max-w-2xl space-y-2.5 px-4 pb-2 pt-2 ${
        isAmber ? 'relative' : ''
      }`}
    >
      <div className="flex items-center gap-2">
        <div
          className={`flex flex-1 items-center gap-2 ${
            isEditorial
              ? 'border-b border-[#96643B]/45 bg-transparent px-1 py-1.5 font-serif'
              : isCafe
                ? 'border-b border-stone-300 bg-transparent px-1 py-1.5 font-serif'
                : isWarm
                  ? 'rounded-full border border-[#EADCD0] bg-white px-3.5 py-2.5 shadow-sm'
                  : isAmber
                    ? 'rounded-full border border-white/10 bg-white/[0.05] px-3.5 py-2.5 backdrop-blur'
                    : `rounded-full px-3 py-2 ${isDark ? 'bg-white/10' : 'bg-stone-100'}`
          }`}
        >
          <Search
            size={15}
            className={
              isEditorial
                ? 'text-[#96643B]'
                : isWarm
                  ? 'text-[#A28B78]'
                  : isAmber
                    ? 'text-white/40'
                    : isDark
                      ? 'text-slate-400'
                      : 'text-stone-400'
            }
          />
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder={
              isEditorial || isCafe
                ? 'Search the menu…'
                : isWarm
                  ? 'Search burgers, chips, drinks…'
                  : isAmber
                    ? 'Search dishes, burgers, drinks…'
                    : 'Search dishes…'
            }
            className={`w-full bg-transparent text-xs outline-none ${
              isEditorial
                ? 'text-[#211812] placeholder:italic placeholder:text-[#4A3E34]/70'
                : isCafe
                  ? 'text-[#1C1A17] placeholder:italic placeholder:text-stone-400'
                  : isWarm
                    ? 'text-[#2A1B12] placeholder:text-[#A28B78]'
                    : isAmber
                      ? 'text-white placeholder:text-white/35'
                      : isDark
                        ? 'text-white placeholder:text-slate-500'
                        : 'text-stone-700 placeholder:text-stone-400'
            }`}
          />
          {search ? (
            <button type="button" onClick={() => setSearch('')} aria-label="Clear search">
              <X
                size={14}
                className={isWarm ? 'text-[#A28B78]' : isDark ? 'text-slate-400' : 'text-stone-400'}
              />
            </button>
          ) : null}
        </div>
        {restaurant.wifi_name || restaurant.wifi_password ? (
          <button
            type="button"
            onClick={() => setWifiOpen(true)}
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${
              isWarm
                ? 'border border-[#EADCD0] bg-white text-[#5B4636] shadow-sm'
                : isAmber
                  ? 'border border-white/10 bg-white/[0.05] text-white'
                  : isDark
                    ? 'bg-white/10 text-white'
                    : 'bg-stone-100 text-stone-700'
            }`}
            aria-label="Guest Wi-Fi"
          >
            <Wifi size={15} />
          </button>
        ) : null}
      </div>

      <div className={`no-scrollbar flex items-center overflow-x-auto pb-0.5 ${isEditorial || isCafe ? 'gap-4' : 'gap-2'}`}>
        <button
          type="button"
          data-category-pill="all"
          onClick={() => selectCategory('all')}
          className={`${pillBase} shrink-0 whitespace-nowrap ${
            activeCategory === 'all' ? pillActive : pillIdle
          }`}
          style={
            activeCategory === 'all'
              ? isCafe
                ? { borderColor: accent, color: accent }
                : isEditorial
                  ? undefined
                  : { background: accent, color: accentText }
              : undefined
          }
        >
          All
        </button>
        {categories.map((category) => (
          <button
            key={category.id}
            type="button"
            data-category-pill={category.id}
            onClick={() => selectCategory(category.id)}
            className={`${pillBase} shrink-0 whitespace-nowrap ${
              activeCategory === category.id ? pillActive : pillIdle
            }`}
            style={
              activeCategory === category.id
                ? isCafe
                  ? { borderColor: accent, color: accent }
                  : isEditorial
                    ? undefined
                    : { background: accent, color: accentText }
                : undefined
            }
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
      </div>

      {languages.length > 1 ? (
        <div className="flex flex-wrap items-center gap-1.5">
          <span
            className={`mr-0.5 text-[10px] font-semibold uppercase tracking-wider ${
              isEditorial ? 'text-[#4A3E34]' : isDark ? 'text-slate-500' : 'text-stone-400'
            }`}
          >
            Menu language
          </span>
          {LANGUAGES.filter((language) => languages.includes(language.id)).map((language) => (
            <button
              key={language.id}
              type="button"
              onClick={() => changeLang(language.id)}
              aria-pressed={lang === language.id}
              title={`Read the menu in ${language.label}`}
              className={`rounded-full px-2.5 py-1 text-[11px] font-semibold transition ${
                lang === language.id
                  ? isEditorial
                    ? 'text-[#FAF6EF]'
                    : 'text-black'
                  : isDark
                    ? 'bg-white/10 text-slate-300 hover:bg-white/15'
                    : 'bg-black/5 text-stone-600 hover:bg-black/10'
              }`}
              style={
                lang === language.id ? { background: accent, color: accentText } : undefined
              }
            >
              {language.label}
            </button>
          ))}
        </div>
      ) : null}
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
            style={{ background: accent, color: accentText }}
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
                style={{ background: withAlpha(accent, 0.9), color: readableText(accent) }}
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
