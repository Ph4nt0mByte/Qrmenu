import { Star } from 'lucide-react';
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
      className="flex h-full w-full items-center justify-center text-xl font-semibold"
      style={{ backgroundColor: withAlpha(accent, 0.14), color: accent }}
    >
      {itemName(item, lang).charAt(0)}
    </div>
  );
}

export default function TerracottaTheme({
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
    <div className="min-h-screen bg-[#FBF6F0] text-[#2A1F1A]">
      <div
        data-sticky-header
        className="sticky top-0 z-30 border-b border-[#EFE2D6] bg-[#FBF6F0]/95 backdrop-blur"
      >
        <header className="mx-auto flex max-w-2xl items-center gap-3 px-4 pb-3 pt-4">
          <div className="h-14 w-14 shrink-0 overflow-hidden rounded-2xl border border-white bg-white shadow-sm">
            {restaurant.logo_url ? (
              <img
                src={assetUrl(restaurant.logo_url)}
                alt={`${restaurant.name} logo`}
                className="h-full w-full object-cover"
              />
            ) : (
              <div
                className="flex h-full w-full items-center justify-center text-lg font-bold text-white"
                style={{ backgroundColor: accent }}
              >
                {restaurant.name.charAt(0).toUpperCase()}
              </div>
            )}
          </div>

          <div className="min-w-0 flex-1">
            <h1 className="truncate font-serif text-[21px] font-semibold leading-tight text-[#2A1F1A]">
              {restaurant.name}
            </h1>
            {subtitleParts.length > 0 ? (
              <p className="mt-0.5 truncate text-[10px] text-[#8A7668]">
                {subtitleParts.join(' · ')}
              </p>
            ) : null}
            {table ? (
              <span
                className="mt-1.5 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold"
                style={{ backgroundColor: withAlpha(accent, 0.14), color: accent }}
              >
                <Star size={10} fill="currentColor" /> Table {table}
              </span>
            ) : null}
          </div>
        </header>

        {toolbar}
      </div>

      <main className="mx-auto max-w-2xl space-y-6 px-4 pb-24 pt-4">
        {filtered.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#E3D2C4] bg-white/60 p-8 text-center text-sm text-[#8A7668]">
            No dishes match your search or filters.
          </div>
        ) : (
          filtered.map(({ category, items }) => (
            <section key={category.id} data-category-section={category.id}>
              <div className="mb-3 flex items-center gap-2">
                <h2 className="text-[13px] font-extrabold uppercase tracking-wide text-[#2A1F1A]">
                  {categoryName(category, lang)}
                </h2>
                <span
                  className="rounded-full px-2 py-0.5 text-[10px] font-bold tabular-nums"
                  style={{ backgroundColor: withAlpha(accent, 0.16), color: accent }}
                >
                  {items.length}
                </span>
              </div>

              <ul className="space-y-3">
                {items.map((item) => (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => onSelectItem(item)}
                      className={`flex w-full items-stretch gap-3 rounded-2xl border border-[#F1E6DC] bg-[#FFFDFB] p-3 text-left shadow-[0_2px_10px_rgba(42,31,26,0.05)] transition active:scale-[0.99] ${
                        item.is_available ? 'hover:shadow-md' : 'opacity-55'
                      }`}
                    >
                      <div className="flex min-w-0 flex-1 flex-col justify-between">
                        <div>
                          <div className="flex flex-wrap items-center gap-1.5">
                            <p className="text-[15px] font-bold leading-snug text-[#2A1F1A]">
                              {itemName(item, lang)}
                            </p>
                            {item.is_fasting ? (
                              <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                                Plant-Based
                              </span>
                            ) : null}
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
                            <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-[#7A6658]">
                              {itemDescription(item, lang)}
                            </p>
                          ) : null}
                        </div>

                        <p
                          className="mt-2 text-[14px] font-bold tabular-nums"
                          style={{ color: accent }}
                        >
                          {formatPrice(item.price, item.currency)}
                        </p>
                      </div>

                      <div className="relative h-[96px] w-[96px] shrink-0 overflow-hidden rounded-xl bg-[#F4EBE3]">
                        <Thumb item={item} lang={lang} accent={accent} />
                        <span
                          className="absolute bottom-1 right-1 rounded-lg px-2 py-0.5 text-[10px] font-bold shadow"
                          style={{ backgroundColor: accent, color: readableText(accent) }}
                        >
                          View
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
