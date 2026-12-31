import { Flame, Leaf, Plus, Star } from 'lucide-react';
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

function Banner({ item, lang, accent }: { item: MenuItem; lang: MenuThemeProps['lang']; accent: string }) {
  const src = assetUrl(item.image_url);
  if (src) {
    return (
      <img
        src={src}
        alt={item.name_en}
        loading="lazy"
        className="h-40 w-full object-cover"
      />
    );
  }
  return (
    <div
      className="flex h-40 w-full items-center justify-center"
      style={{
        background: `linear-gradient(135deg, ${withAlpha(accent, 0.35)}, #232327 75%)`,
      }}
    >
      <span className="text-4xl font-black text-white/20">
        {itemName(item, lang).charAt(0)}
      </span>
    </div>
  );
}

export default function EmberGrillTheme({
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
    <div className="min-h-screen bg-[#141416] text-slate-100">
      <div
        data-sticky-header
        className="sticky top-0 z-30 border-b border-white/10 bg-[#141416]/95 backdrop-blur"
      >
        <header className="mx-auto flex max-w-2xl items-center gap-3 px-4 pb-3 pt-4">
          <div
            className="h-14 w-14 shrink-0 overflow-hidden rounded-full border-2 bg-[#1E1E22] p-0.5"
            style={{ borderColor: withAlpha(accent, 0.8) }}
          >
            {restaurant.logo_url ? (
              <img
                src={assetUrl(restaurant.logo_url)}
                alt={`${restaurant.name} logo`}
                className="h-full w-full rounded-full object-cover"
              />
            ) : (
              <div
                className="flex h-full w-full items-center justify-center rounded-full text-lg font-black"
                style={{ color: accent }}
              >
                {restaurant.name.charAt(0).toUpperCase()}
              </div>
            )}
          </div>

          <div className="min-w-0 flex-1">
            <h1 className="truncate text-[19px] font-extrabold leading-tight text-white">
              {restaurant.name}
            </h1>
            {subtitleParts.length > 0 ? (
              <p className="mt-0.5 truncate text-[11px] text-slate-400">
                {subtitleParts.join(' · ')}
              </p>
            ) : null}
          </div>

          {table ? (
            <span
              className="shrink-0 rounded-full px-2.5 py-1 text-[11px] font-bold"
              style={{
                backgroundColor: withAlpha(accent, 0.16),
                color: accent,
              }}
            >
              Table {table}
            </span>
          ) : null}
        </header>

        {toolbar}
      </div>

      <main className="mx-auto max-w-2xl space-y-7 px-4 pb-24 pt-4">
        {filtered.length === 0 ? (
          <div className="rounded-2xl border border-white/10 bg-[#1E1E22] p-8 text-center text-sm text-slate-400">
            No dishes match your search or filters.
          </div>
        ) : (
          filtered.map(({ category, items }) => (
            <section key={category.id} data-category-section={category.id}>
              <div className="mb-3 flex items-center gap-2">
                <Flame size={18} style={{ color: accent }} fill={accent} />
                <h2 className="text-[15px] font-extrabold uppercase tracking-wide text-white">
                  {categoryName(category, lang)}
                </h2>
                <span className="text-sm font-semibold text-slate-400">({items.length})</span>
              </div>

              <ul className="space-y-4">
                {items.map((item) => (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => onSelectItem(item)}
                      className={`group w-full overflow-hidden rounded-2xl border border-white/10 bg-[#1E1E22] text-left shadow-lg transition active:scale-[0.99] ${
                        item.is_available ? 'hover:border-white/20' : 'opacity-55'
                      }`}
                    >
                      <div className="relative">
                        <Banner item={item} lang={lang} accent={accent} />

                        <div className="absolute left-3 top-3 flex flex-wrap items-center gap-1.5">
                          {item.is_popular ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-black/65 px-2.5 py-1 text-[10px] font-semibold text-amber-300 backdrop-blur">
                              <Star size={10} fill="currentColor" /> Best Seller
                            </span>
                          ) : null}
                          {item.is_fasting ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-black/65 px-2.5 py-1 text-[10px] font-semibold text-emerald-300 backdrop-blur">
                              <Leaf size={10} /> Plant-Based
                            </span>
                          ) : null}
                          {item.is_spicy ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-black/65 px-2.5 py-1 text-[10px] font-semibold text-red-300 backdrop-blur">
                              <Flame size={10} /> Spicy
                            </span>
                          ) : null}
                        </div>

                        <span className="absolute right-3 top-3 rounded-full bg-black/65 px-3 py-1.5 text-[12px] font-bold text-white backdrop-blur">
                          {formatPrice(item.price, item.currency)}
                        </span>

                        {!item.is_available ? (
                          <div className="absolute inset-0 flex items-center justify-center bg-black/55">
                            <span className="rounded-full bg-white px-3 py-1 text-[10px] font-bold uppercase text-black">
                              Sold out
                            </span>
                          </div>
                        ) : null}
                      </div>

                      <div className="flex items-end gap-3 px-4 pb-4 pt-3">
                        <div className="min-w-0 flex-1">
                          <p className="text-[15px] font-bold leading-snug text-white">
                            {itemName(item, lang)}
                          </p>
                          {itemDescription(item, lang) ? (
                            <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-slate-400">
                              {itemDescription(item, lang)}
                            </p>
                          ) : null}
                        </div>

                        <span
                          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full shadow-md transition group-hover:brightness-110"
                          style={{ background: accent, color: readableText(accent) }}
                        >
                          <Plus size={20} strokeWidth={2.5} />
                        </span>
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
