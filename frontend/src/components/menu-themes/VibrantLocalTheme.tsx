import { Flame, Leaf, Star } from 'lucide-react';
import { assetUrl } from '../../api/client';
import type { MenuItem } from '../../types';
import {
  categoryName,
  formatPrice,
  itemDescription,
  itemName,
  withAlpha,
  type MenuThemeProps,
} from '../../themes/themes';

function Card({ item, lang, accent, onSelect }: { item: MenuItem; lang: MenuThemeProps['lang']; accent: string; onSelect: () => void }) {
  const src = assetUrl(item.image_url);
  return (
    <button
      type="button"
      onClick={onSelect}
      className={`flex w-full items-center gap-3 rounded-[22px] bg-white p-3 text-left shadow-[0_6px_20px_rgba(0,0,0,0.06)] transition active:scale-[0.99] ${
        item.is_available ? '' : 'opacity-55'
      }`}
    >
      {src ? (
        <img
          src={src}
          alt={item.name_en}
          loading="lazy"
          className="h-20 w-20 shrink-0 rounded-2xl object-cover"
        />
      ) : (
        <div
          className="flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl text-2xl font-black text-white"
          style={{ background: `linear-gradient(135deg, ${accent}, ${withAlpha(accent, 0.5)})` }}
        >
          {itemName(item, 'en').charAt(0)}
        </div>
      )}
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1">
          <h3 className="truncate text-sm font-extrabold text-stone-800">{itemName(item, lang)}</h3>
          {item.is_popular ? <Star size={12} fill={accent} style={{ color: accent }} /> : null}
        </div>
        <p className="mt-0.5 line-clamp-2 text-[11px] leading-snug text-stone-500">
          {itemDescription(item, lang)}
        </p>
        <div className="mt-1.5 flex items-center gap-1.5">
          {item.is_fasting ? (
            <span className="inline-flex items-center gap-0.5 rounded-full bg-emerald-100 px-1.5 py-0.5 text-[9px] font-semibold text-emerald-700">
              <Leaf size={9} /> Fasting
            </span>
          ) : null}
          {item.is_spicy ? (
            <span className="inline-flex items-center gap-0.5 rounded-full bg-red-100 px-1.5 py-0.5 text-[9px] font-semibold text-red-600">
              <Flame size={9} /> Spicy
            </span>
          ) : null}
        </div>
      </div>
      <div className="flex shrink-0 flex-col items-end gap-1">
        <span
          className="rounded-full px-2.5 py-1 text-[11px] font-extrabold text-white"
          style={{ background: accent }}
        >
          {formatPrice(item.price, item.currency)}
        </span>
        {!item.is_available ? (
          <span className="text-[9px] font-semibold uppercase text-stone-400">Sold out</span>
        ) : null}
      </div>
    </button>
  );
}

export default function VibrantLocalTheme({
  restaurant,
  lang,
  accent,
  table,
  toolbar,
  filtered,
  onSelectItem,
}: MenuThemeProps) {
  return (
    <div className="min-h-screen bg-[#fff7ed] text-stone-800">
      <header className="relative overflow-hidden rounded-b-[36px] bg-gradient-to-br from-rose-500 via-orange-400 to-amber-400 px-6 pb-8 pt-10 text-white">
        <div className="absolute -right-8 -top-8 h-32 w-32 rounded-full bg-white/20 blur-2xl" />
        <div className="relative flex items-center gap-3">
          {restaurant.logo_url ? (
            <img
              src={assetUrl(restaurant.logo_url)}
              alt={`${restaurant.name} logo`}
              className="h-16 w-16 rounded-2xl border-2 border-white/60 object-cover shadow-lg"
            />
          ) : (
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-white/25 text-2xl font-black backdrop-blur">
              {restaurant.name.charAt(0)}
            </div>
          )}
          <div className="min-w-0 flex-1">
            <h1 className="truncate text-2xl font-black tracking-tight drop-shadow">{restaurant.name}</h1>
            {restaurant.tagline ? (
              <p className="truncate text-xs font-medium text-white/90">{restaurant.tagline}</p>
            ) : null}
          </div>
        </div>
        <div className="relative mt-4 flex flex-wrap items-center gap-2 text-[11px] font-semibold">
          {table ? (
            <span className="rounded-full bg-white/20 px-3 py-1 backdrop-blur">Table {table}</span>
          ) : null}
          {restaurant.address ? (
            <span className="rounded-full bg-white/15 px-3 py-1 backdrop-blur">
              {restaurant.address}
            </span>
          ) : null}
        </div>
      </header>

      <div className="sticky top-0 z-20 bg-[#fff7ed]/95 px-4 py-3 backdrop-blur">
        {toolbar}
      </div>

      <main className="px-4 pb-32 pt-2">
        {filtered.length === 0 ? (
          <p className="py-16 text-center text-sm text-stone-500">No dishes found.</p>
        ) : (
          filtered.map(({ category, items }) => (
            <section key={category.id} className="mt-5">
              <div className="mb-3 flex items-center gap-2">
                <span
                  className="rounded-full px-3 py-1 text-xs font-extrabold uppercase tracking-wide text-white"
                  style={{ background: accent }}
                >
                  {categoryName(category, lang)}
                </span>
                <span className="text-[11px] font-semibold text-stone-400">{items.length}</span>
              </div>
              <div className="space-y-2.5">
                {items.map((item) => (
                  <Card
                    key={item.id}
                    item={item}
                    lang={lang}
                    accent={accent}
                    onSelect={() => onSelectItem(item)}
                  />
                ))}
              </div>
            </section>
          ))
        )}
      </main>
    </div>
  );
}
