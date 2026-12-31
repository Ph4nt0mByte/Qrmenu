import { MapPin, Plus, Star } from 'lucide-react';
import { assetUrl } from '../../api/client';
import type { MenuItem } from '../../types';
import {
  categoryName,
  formatPrice,
  itemDescription,
  itemName,
  readableText,
  withAlpha,
  type MenuThemeProps,
} from '../../themes/themes';

function Thumb({ item, lang, accent }: { item: MenuItem; lang: MenuThemeProps['lang']; accent: string }) {
  const src = assetUrl(item.image_url);
  if (src) {
    return (
      <img
        src={src}
        alt={item.name_en}
        loading="lazy"
        className="h-full w-full object-cover"
      />
    );
  }
  return (
    <div
      className="flex h-full w-full items-center justify-center text-xl font-bold"
      style={{ backgroundColor: withAlpha(accent, 0.16), color: withAlpha(accent, 0.85) }}
    >
      {itemName(item, lang).charAt(0)}
    </div>
  );
}

export default function AmberNoirTheme({
  restaurant,
  lang,
  accent,
  table,
  toolbar,
  filtered,
  onSelectItem,
}: MenuThemeProps) {
  const subtitleParts = [restaurant.address, restaurant.tagline].filter(Boolean);

  return (
    <div className="min-h-screen bg-[#12100E] text-[#F5F1EA]">
      <div
        data-sticky-header
        className="sticky top-0 z-30 overflow-hidden border-b border-white/[0.08] bg-[#12100E]/95 backdrop-blur"
      >
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background: `radial-gradient(120% 90% at 50% -25%, ${withAlpha(accent, 0.24)}, transparent 62%)`,
          }}
        />
        <header className="relative mx-auto flex max-w-2xl items-center gap-3 px-4 pb-3 pt-4">
          <div
            className="h-14 w-14 shrink-0 overflow-hidden rounded-full border bg-[#1B1815] shadow-[0_0_24px_rgba(0,0,0,0.45)]"
            style={{ borderColor: withAlpha(accent, 0.35) }}
          >
            {restaurant.logo_url ? (
              <img
                src={assetUrl(restaurant.logo_url)}
                alt={`${restaurant.name} logo`}
                className="h-full w-full object-cover"
              />
            ) : (
              <div
                className="flex h-full w-full items-center justify-center text-lg font-black"
                style={{ color: accent }}
              >
                {restaurant.name.charAt(0).toUpperCase()}
              </div>
            )}
          </div>

          <div className="min-w-0 flex-1">
            <h1 className="truncate text-[21px] font-extrabold leading-tight tracking-tight text-white">
              {restaurant.name}
            </h1>
            {subtitleParts.length > 0 ? (
              <p className="mt-0.5 flex items-center gap-1 truncate text-[11px] text-[#D8A77B]">
                <MapPin size={11} className="shrink-0" style={{ color: accent }} />
                <span className="truncate">{subtitleParts.join(' · ')}</span>
              </p>
            ) : null}
            {table ? (
              <span className="mt-1 inline-flex items-center gap-1 rounded-md border border-white/10 bg-white/[0.05] px-2 py-0.5 text-[10px] font-semibold text-[#E8DDD1]">
                <Star size={10} fill="currentColor" style={{ color: accent }} /> Table {table}
              </span>
            ) : null}
          </div>
        </header>

        <div className="relative">{toolbar}</div>
      </div>

      <main className="mx-auto max-w-2xl space-y-6 px-4 pb-24 pt-4">
        {filtered.length === 0 ? (
          <div className="rounded-2xl border border-white/10 bg-[#1B1815] p-8 text-center text-sm text-[#B8AEA3]">
            No dishes match your search or filters.
          </div>
        ) : (
          filtered.map(({ category, items }) => (
            <section key={category.id} data-category-section={category.id}>
              <div className="mb-3 flex items-center gap-2.5">
                <span
                  className="h-5 w-1.5 rounded-full"
                  style={{ background: accent }}
                />
                <h2 className="text-[15px] font-extrabold uppercase tracking-wider text-white">
                  {categoryName(category, lang)}
                </h2>
                <span className="text-xs font-medium text-white/40">({items.length})</span>
              </div>

              <ul className="space-y-3">
                {items.map((item) => (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => onSelectItem(item)}
                      className={`flex w-full items-stretch gap-3 rounded-2xl border border-white/[0.08] bg-[#1B1815] p-3.5 text-left shadow-[0_10px_30px_rgba(0,0,0,0.25)] transition active:scale-[0.99] ${
                        item.is_available ? 'hover:border-white/20 hover:bg-[#201C18]' : 'opacity-55'
                      }`}
                    >
                      <div className="flex min-w-0 flex-1 flex-col justify-between">
                        <div>
                          <div className="flex flex-wrap items-center gap-1.5">
                            <p className="text-[15.5px] font-bold leading-snug text-white">
                              {itemName(item, lang)}
                            </p>
                            {item.is_popular ? (
                              <span
                                className="rounded-full px-2 py-0.5 text-[10px] font-semibold"
                                style={{
                                  backgroundColor: withAlpha(accent, 0.16),
                                  color: accent,
                                }}
                              >
                                Best Seller
                              </span>
                            ) : null}
                            {item.is_fasting ? (
                              <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold text-emerald-400">
                                Plant-Based
                              </span>
                            ) : null}
                            {item.is_spicy ? (
                              <span className="rounded-full bg-red-500/15 px-2 py-0.5 text-[10px] font-semibold text-red-400">
                                Spicy
                              </span>
                            ) : null}
                            {!item.is_available ? (
                              <span className="rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-semibold text-zinc-400">
                                Sold out
                              </span>
                            ) : null}
                          </div>
                          {itemDescription(item, lang) ? (
                            <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-[#B8AEA3]">
                              {itemDescription(item, lang)}
                            </p>
                          ) : null}
                        </div>

                        <div className="mt-3 flex items-center justify-between gap-2">
                          <span
                            className="text-[15px] font-extrabold tabular-nums"
                            style={{ color: accent }}
                          >
                            {formatPrice(item.price, item.currency)}
                          </span>
                          {item.is_available ? (
                            <span className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-white/[0.03] px-3 py-1.5 text-[11px] font-semibold text-white/90 transition hover:border-white/25 hover:bg-white/[0.07]">
                              <Plus size={13} strokeWidth={2.5} /> Add
                            </span>
                          ) : null}
                        </div>
                      </div>

                      <div
                        className="h-[100px] w-[100px] shrink-0 overflow-hidden rounded-xl border border-white/10 bg-[#24201C]"
                        style={{ boxShadow: `0 0 0 1px ${withAlpha(accent, 0.08)}` }}
                      >
                        <Thumb item={item} lang={lang} accent={accent} />
                      </div>
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          ))
        )}
      </main>
    </div>
  );
}
