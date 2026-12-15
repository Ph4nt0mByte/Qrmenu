import { Flame, Leaf, Star } from 'lucide-react';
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

function Thumb({ item, accent }: { item: MenuItem; accent: string }) {
  const src = assetUrl(item.image_url);
  if (!src) {
    return (
      <div
        className="flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl text-xl font-black"
        style={{ backgroundColor: withAlpha(accent, 0.12), color: accent }}
      >
        {itemName(item, 'en').charAt(0)}
      </div>
    );
  }
  return (
    <img
      src={src}
      alt={item.name_en}
      loading="lazy"
      className="h-20 w-20 shrink-0 rounded-2xl border border-amber-200/80 object-cover"
    />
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
  const primary = accent || '#C2410C';
  const subtitleParts = [restaurant.tagline, restaurant.address].filter(Boolean);
  const hasFasting = filtered.some(({ items }) => items.some((item) => item.is_fasting));

  return (
    <div className="min-h-screen bg-[#FFFBEB] text-stone-900">
      <div
        data-sticky-header
        className="sticky top-0 z-30 bg-[#FFFBEB]/95 backdrop-blur"
      >
      <header
        className="border-b border-amber-200/80 px-4 pb-3 pt-4"
        style={{
          background: `linear-gradient(135deg, ${withAlpha(primary, 0.14)}, #FFFBEB 65%)`,
        }}
      >
        <div className="mx-auto flex max-w-2xl items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            {restaurant.logo_url ? (
              <img
                src={assetUrl(restaurant.logo_url)}
                alt={`${restaurant.name} logo`}
                className="h-14 w-14 shrink-0 rounded-2xl border-2 border-white object-cover shadow-md"
              />
            ) : (
              <div
                className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl text-xl font-black text-white shadow-md"
                style={{ background: primary }}
              >
                {restaurant.name.charAt(0)}
              </div>
            )}
            <div className="min-w-0">
              <h1 className="truncate text-lg font-extrabold tracking-tight text-stone-900">
                {restaurant.name}
              </h1>
              {subtitleParts.length > 0 ? (
                <p className="mt-0.5 truncate text-xs text-stone-600">
                  {subtitleParts.join(' · ')}
                </p>
              ) : null}
            </div>
          </div>

          {table ? (
            <span
              className="shrink-0 rounded-full px-3 py-1 text-xs font-bold text-white shadow-sm"
              style={{ background: primary, color: readableText(primary) }}
            >
              Table {table}
            </span>
          ) : null}
        </div>

        {hasFasting ? (
          <div className="mx-auto mt-3 flex max-w-2xl items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50/90 px-3 py-2 text-xs text-emerald-900">
            <Leaf size={15} className="shrink-0 text-emerald-600" />
            <span className="font-medium">
              Fasting (<span className="font-bold">የጾም</span>) &amp; Non-Fasting dishes clearly marked
            </span>
          </div>
        ) : null}
      </header>

      {toolbar}
      </div>

      <main className="mx-auto max-w-2xl space-y-6 px-4 pb-24 pt-3">
        {filtered.length === 0 ? (
          <div className="rounded-2xl border border-amber-200 bg-white p-8 text-center text-sm text-stone-500">
            No dishes match your search or filters.
          </div>
        ) : (
          filtered.map(({ category, items }) => (
            <section key={category.id} data-category-section={category.id}>
              <div className="mb-3 flex items-center justify-between">
                <h2 className="text-base font-extrabold tracking-tight text-stone-900">
                  {categoryName(category, lang)}
                  {category.name_am && lang === 'en' ? (
                    <span className="ml-2 text-xs font-semibold text-stone-500">
                      · {category.name_am}
                    </span>
                  ) : null}
                </h2>
                <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-bold text-amber-900">
                  {items.length}
                </span>
              </div>

              <ul className="space-y-3">
                {items.map((item) => (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => onSelectItem(item)}
                      className={`flex w-full items-stretch justify-between gap-3 rounded-2xl border border-amber-200/80 bg-white p-3.5 text-left shadow-sm transition active:scale-[0.99] ${
                        item.is_available ? 'hover:border-amber-300' : 'opacity-55'
                      }`}
                    >
                      <div className="flex min-w-0 flex-1 flex-col justify-between">
                        <div>
                          <p className="text-sm font-bold text-stone-900">
                            {itemName(item, lang)}
                            {item.name_am && lang === 'en' ? (
                              <span className="ml-1.5 text-xs font-medium text-stone-500">
                                ({item.name_am})
                              </span>
                            ) : null}
                          </p>
                          {itemDescription(item, lang) ? (
                            <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-stone-600">
                              {itemDescription(item, lang)}
                            </p>
                          ) : null}
                        </div>

                        <div className="mt-2.5 flex items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-1.5 text-[10px]">
                            {item.is_fasting ? (
                              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 font-semibold text-emerald-800">
                                <Leaf size={10} /> የጾም · Fasting
                              </span>
                            ) : null}
                            {item.is_popular ? (
                              <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 font-semibold text-amber-900">
                                <Star size={10} /> Popular
                              </span>
                            ) : null}
                            {item.is_spicy ? (
                              <span className="inline-flex items-center gap-1 rounded-full bg-red-100 px-2 py-0.5 font-semibold text-red-700">
                                <Flame size={10} /> Spicy
                              </span>
                            ) : null}
                            {!item.is_available ? (
                              <span className="rounded-full bg-stone-200 px-2 py-0.5 font-semibold text-stone-600">
                                Sold out
                              </span>
                            ) : null}
                          </div>

                          <span className="shrink-0 text-sm font-extrabold" style={{ color: primary }}>
                            {formatPrice(item.price, item.currency)}
                          </span>
                        </div>
                      </div>

                      <Thumb item={item} accent={primary} />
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
