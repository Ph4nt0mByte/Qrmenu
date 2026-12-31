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
      className="flex h-full w-full items-center justify-center font-serif text-xl"
      style={{ backgroundColor: withAlpha(accent, 0.14), color: accent }}
    >
      {itemName(item, lang).charAt(0)}
    </div>
  );
}

export default function EmeraldGoldTheme({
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
    <div className="min-h-screen bg-[#0E2A22] text-[#F5EFD8]">
      <div
        data-sticky-header
        className="sticky top-0 z-30 border-b bg-[#0E2A22]/95 backdrop-blur"
        style={{ borderColor: withAlpha(accent, 0.25) }}
      >
        <header className="mx-auto flex max-w-2xl items-center gap-3 px-4 pb-3 pt-4">
          <div
            className="h-14 w-14 shrink-0 overflow-hidden rounded-full border-2 bg-[#133228]"
            style={{ borderColor: withAlpha(accent, 0.8) }}
          >
            {restaurant.logo_url ? (
              <img
                src={assetUrl(restaurant.logo_url)}
                alt={`${restaurant.name} logo`}
                className="h-full w-full object-cover"
              />
            ) : (
              <div
                className="flex h-full w-full items-center justify-center font-serif text-lg font-bold"
                style={{ color: accent }}
              >
                {restaurant.name.charAt(0).toUpperCase()}
              </div>
            )}
          </div>

          <div className="min-w-0 flex-1">
            <h1
              className="truncate font-serif text-[22px] font-semibold leading-tight"
              style={{ color: accent }}
            >
              {restaurant.name}
            </h1>
            {subtitleParts.length > 0 ? (
              <p className="mt-0.5 truncate text-[11px] text-[#A9BFB2]">
                {subtitleParts.join(' · ')}
              </p>
            ) : null}
            {table ? (
              <span
                className="mt-1 inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold"
                style={{
                  borderColor: withAlpha(accent, 0.4),
                  backgroundColor: withAlpha(accent, 0.12),
                  color: accent,
                }}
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
          <div
            className="rounded-2xl border p-8 text-center text-sm text-[#A9BFB2]"
            style={{ borderColor: withAlpha(accent, 0.3), backgroundColor: '#133228' }}
          >
            No dishes match your search or filters.
          </div>
        ) : (
          filtered.map(({ category, items }) => (
            <section key={category.id} data-category-section={category.id}>
              <div className="mb-3 flex items-center gap-2">
                <span className="h-4 w-1 rounded-full" style={{ background: accent }} />
                <h2 className="font-serif text-[16px] font-semibold uppercase tracking-wide text-[#F5EFD8]">
                  {categoryName(category, lang)}
                </h2>
                <span className="text-xs font-medium text-[#A9BFB2]">({items.length})</span>
              </div>

              <ul className="space-y-3">
                {items.map((item) => (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => onSelectItem(item)}
                      className={`flex w-full items-stretch gap-3 rounded-2xl p-3 text-left transition active:scale-[0.99] ${
                        item.is_available ? 'hover:brightness-110' : 'opacity-55'
                      }`}
                      style={{
                        backgroundColor: '#133228',
                        border: `1px solid ${withAlpha(accent, 0.32)}`,
                      }}
                    >
                      <div className="flex min-w-0 flex-1 flex-col justify-between">
                        <div>
                          <div className="flex flex-wrap items-center gap-1.5">
                            <p className="text-[15px] font-bold leading-snug text-[#F5EFD8]">
                              {itemName(item, lang)}
                            </p>
                            {item.is_popular ? (
                              <span
                                className="rounded-full px-2 py-0.5 text-[10px] font-semibold"
                                style={{
                                  backgroundColor: withAlpha(accent, 0.2),
                                  color: accent,
                                }}
                              >
                                Best Seller
                              </span>
                            ) : null}
                            {item.is_fasting ? (
                              <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold text-emerald-300">
                                Plant-Based
                              </span>
                            ) : null}
                            {item.is_spicy ? (
                              <span className="rounded-full bg-red-500/15 px-2 py-0.5 text-[10px] font-semibold text-red-300">
                                Spicy
                              </span>
                            ) : null}
                            {!item.is_available ? (
                              <span className="rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-semibold text-[#A9BFB2]">
                                Sold out
                              </span>
                            ) : null}
                          </div>
                          {itemDescription(item, lang) ? (
                            <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-[#A9BFB2]">
                              {itemDescription(item, lang)}
                            </p>
                          ) : null}
                        </div>

                        <div className="mt-2 flex items-center justify-between gap-2">
                          <span
                            className="text-[14px] font-bold tabular-nums"
                            style={{ color: accent }}
                          >
                            {formatPrice(item.price, item.currency)}
                          </span>
                          <span
                            className="rounded-full px-3 py-1 text-[10px] font-bold"
                            style={{ backgroundColor: accent, color: readableText(accent) }}
                          >
                            + View
                          </span>
                        </div>
                      </div>

                      <div
                        className="h-[96px] w-[96px] shrink-0 overflow-hidden rounded-xl border"
                        style={{
                          backgroundColor: '#0B241D',
                          borderColor: withAlpha(accent, 0.25),
                        }}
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
