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
      className="flex h-full w-full items-center justify-center font-serif text-2xl font-semibold"
      style={{ backgroundColor: withAlpha(accent, 0.12), color: withAlpha(accent, 0.75) }}
    >
      {itemName(item, lang).charAt(0)}
    </div>
  );
}

export default function WarmBistroTheme({
  restaurant,
  lang,
  accent,
  table,
  toolbar,
  filtered,
  onSelectItem,
}: MenuThemeProps) {
  const subtitleParts = [restaurant.address, restaurant.tagline].filter(Boolean);
  const hasPopular = filtered.some(({ items }) => items.some((item) => item.is_popular));

  return (
    <div className="min-h-screen bg-[#FDFAF5] text-[#2A1B12]">
      <div
        data-sticky-header
        className="sticky top-0 z-30 border-b border-[#F0E4D7] bg-[#FDFAF5]/95 backdrop-blur"
      >
        <header className="mx-auto flex max-w-2xl items-center gap-3 px-4 pb-3 pt-4">
          <div
            className="h-14 w-14 shrink-0 overflow-hidden rounded-full border-2 bg-white p-0.5 shadow-sm"
            style={{ borderColor: withAlpha(accent, 0.35) }}
          >
            {restaurant.logo_url ? (
              <img
                src={assetUrl(restaurant.logo_url)}
                alt={`${restaurant.name} logo`}
                className="h-full w-full rounded-full object-cover"
              />
            ) : (
              <div
                className="flex h-full w-full items-center justify-center rounded-full font-serif text-xl font-bold"
                style={{ backgroundColor: accent, color: readableText(accent) }}
              >
                {restaurant.name.charAt(0).toUpperCase()}
              </div>
            )}
          </div>

          <div className="min-w-0 flex-1">
            <h1 className="truncate font-serif text-[23px] font-bold leading-tight text-[#3A2317]">
              {restaurant.name}
            </h1>
            {subtitleParts.length > 0 ? (
              <p className="mt-0.5 flex items-center gap-1 truncate text-[11px] text-[#8B7665]">
                <MapPin size={11} className="shrink-0" style={{ color: accent }} />
                <span className="truncate">{subtitleParts.join(' · ')}</span>
              </p>
            ) : null}
            {table ? (
              <span
                className="mt-1 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold"
                style={{ backgroundColor: withAlpha(accent, 0.14), color: accent }}
              >
                <Star size={10} fill="currentColor" /> Table {table}
              </span>
            ) : null}
          </div>
        </header>

        {toolbar}
      </div>

      <main className="mx-auto max-w-2xl space-y-6 px-4 pb-24 pt-3">
        {filtered.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#EADBCB] bg-white/70 p-8 text-center text-sm text-[#8B7665]">
            No dishes match your search or filters.
          </div>
        ) : (
          <>
            {hasPopular ? (
              <div className="flex items-center gap-2 rounded-xl border border-[#F3DFC8] bg-[#FFF5E9] px-3.5 py-2.5 text-[12px] font-semibold text-[#9A5A22]">
                <Star size={13} fill="currentColor" style={{ color: accent }} />
                Popular Choices · {restaurant.name}
              </div>
            ) : null}

            {filtered.map(({ category, items }) => (
              <section key={category.id} data-category-section={category.id}>
                <div className="mb-3">
                  <div className="flex items-baseline gap-2">
                    <h2 className="text-[17px] font-extrabold uppercase tracking-wide text-[#3A2317]">
                      {categoryName(category, lang)}
                    </h2>
                    <span className="text-xs font-semibold text-[#B29C8A]">({items.length})</span>
                  </div>
                  <span
                    className="mt-1 block h-1 w-5 rounded-full"
                    style={{ backgroundColor: accent }}
                  />
                </div>

                <ul className="space-y-3">
                  {items.map((item) => (
                    <li key={item.id}>
                      <button
                        type="button"
                        onClick={() => onSelectItem(item)}
                        className={`group flex w-full items-stretch gap-3 rounded-2xl border border-[#F1E3D4] bg-white p-3.5 text-left shadow-[0_2px_12px_rgba(90,50,20,0.06)] transition active:scale-[0.99] ${
                          item.is_available ? 'hover:border-[#E8D2BC] hover:shadow-md' : 'opacity-55'
                        }`}
                      >
                        <div className="flex min-w-0 flex-1 flex-col justify-between">
                          <div>
                            <div className="flex flex-wrap items-center gap-1.5">
                              <p className="text-[15.5px] font-bold leading-snug text-[#2A1B12]">
                                {itemName(item, lang)}
                              </p>
                              {item.is_popular ? (
                                <span
                                  className="inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 text-[10px] font-semibold"
                                  style={{
                                    backgroundColor: withAlpha(accent, 0.12),
                                    color: accent,
                                  }}
                                >
                                  <Star size={9} fill="currentColor" /> Best Seller
                                </span>
                              ) : null}
                              {item.is_fasting ? (
                                <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                                  Plant-Based
                                </span>
                              ) : null}
                              {item.is_spicy ? (
                                <span className="rounded-full bg-red-100 px-2 py-0.5 text-[10px] font-semibold text-red-600">
                                  Spicy
                                </span>
                              ) : null}
                              {!item.is_available ? (
                                <span className="rounded-full bg-stone-200 px-2 py-0.5 text-[10px] font-semibold text-stone-600">
                                  Sold out
                                </span>
                              ) : null}
                            </div>
                            {itemDescription(item, lang) ? (
                              <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-[#6F5A4A]">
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
                              <span
                                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full shadow-md transition group-hover:brightness-110"
                                style={{ backgroundColor: accent, color: readableText(accent) }}
                              >
                                <Plus size={17} strokeWidth={2.6} />
                              </span>
                            ) : null}
                          </div>
                        </div>

                        <div className="relative h-[106px] w-[106px] shrink-0 overflow-hidden rounded-2xl bg-[#F7EDE2]">
                          <Thumb item={item} lang={lang} accent={accent} />
                        </div>
                      </button>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </>
        )}
      </main>
    </div>
  );
}
