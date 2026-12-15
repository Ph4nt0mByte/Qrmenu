import { assetUrl } from '../../api/client';
import type { MenuItem } from '../../types';
import {
  categoryName,
  formatPrice,
  itemDescription,
  itemName,
  type MenuThemeProps,
} from '../../themes/themes';

function Thumb({ item }: { item: MenuItem }) {
  const src = assetUrl(item.image_url);
  if (!src) return null;
  return (
    <img
      src={src}
      alt={item.name_en}
      loading="lazy"
      className="h-14 w-14 shrink-0 rounded-md border border-[#96643B]/40 object-cover"
    />
  );
}

export default function ClassicEditorialTheme({
  restaurant,
  lang,
  table,
  toolbar,
  filtered,
  onSelectItem,
}: MenuThemeProps) {
  const metaParts = [
    restaurant.tagline,
    restaurant.address,
    table ? `Table No. ${table}` : null,
  ].filter(Boolean);

  return (
    <div className="min-h-screen bg-[#E6D9C5] font-serif text-[#211812]">
      <div
        data-sticky-header
        className="sticky top-0 z-30 bg-[#E6D9C5]/95 backdrop-blur"
      >
      <header className="mx-auto max-w-2xl border-b-2 border-double border-[#96643B]/40 px-4 pb-4 pt-5 text-center">
        <div className="mx-auto mb-2.5 flex items-center justify-center gap-3">
          <span className="h-px w-10 bg-gradient-to-r from-transparent to-[#96643B]/70" />
          <div className="flex h-12 w-12 items-center justify-center overflow-hidden rounded-full border-2 border-[#96643B] bg-[#DFCBB0] text-lg font-bold text-[#211812] ring-2 ring-[#96643B]/25 ring-offset-2 ring-offset-[#E6D9C5]">
            {restaurant.logo_url ? (
              <img
                src={assetUrl(restaurant.logo_url)}
                alt={`${restaurant.name} logo`}
                className="h-full w-full object-cover"
              />
            ) : (
              restaurant.name.charAt(0).toUpperCase()
            )}
          </div>
          <span className="h-px w-10 bg-gradient-to-l from-transparent to-[#96643B]/70" />
        </div>

        <h1 className="text-xl font-bold uppercase tracking-[0.14em] text-[#211812]">
          {restaurant.name}
        </h1>
        {metaParts.length > 0 ? (
          <p className="mt-1 text-xs italic text-[#4A3E34]">{metaParts.join(' — ')}</p>
        ) : null}
      </header>

      {toolbar}
      </div>

      <main className="mx-auto max-w-2xl space-y-8 px-4 pb-24 pt-4">
        {filtered.length === 0 ? (
          <div className="border-y border-[#96643B]/30 py-10 text-center text-sm italic text-[#4A3E34]">
            No dishes match your search or filters.
          </div>
        ) : (
          filtered.map(({ category, items }) => (
            <section key={category.id} data-category-section={category.id}>
              <div className="mb-4 text-center">
                <div className="flex items-center justify-center gap-3">
                  <span className="h-px w-8 bg-[#96643B]/50" />
                  <h2 className="text-sm font-bold uppercase tracking-[0.18em] text-[#211812]">
                    {categoryName(category, lang)}
                  </h2>
                  <span className="h-px w-8 bg-[#96643B]/50" />
                </div>
                <p className="mt-0.5 text-[11px] italic text-[#4A3E34]">
                  {items.length} {items.length === 1 ? 'Selection' : 'Selections'}
                </p>
              </div>

              <ul className="divide-y divide-[#96643B]/20">
                {items.map((item) => (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => onSelectItem(item)}
                      className={`flex w-full items-start justify-between gap-3 py-3.5 text-left transition ${
                        item.is_available ? 'hover:bg-[#96643B]/5' : 'opacity-50'
                      }`}
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-baseline gap-2">
                          <span className="text-sm font-bold text-[#211812]">
                            {itemName(item, lang)}
                          </span>
                          <span className="flex-1 border-b border-dotted border-[#96643B]/45" />
                          <span className="shrink-0 text-xs font-bold tabular-nums text-[#211812]">
                            {formatPrice(item.price, item.currency)}
                          </span>
                        </div>

                        {itemDescription(item, lang) ? (
                          <p className="mt-1 line-clamp-2 text-xs italic leading-relaxed text-[#4A3E34]">
                            {itemDescription(item, lang)}
                          </p>
                        ) : null}

                        {(item.is_fasting || item.is_popular || item.is_spicy || !item.is_available) ? (
                          <p className="mt-1.5 text-[10px] font-medium text-[#96643B]">
                            {[
                              item.is_fasting ? 'Fasting' : null,
                              item.is_popular ? 'Popular' : null,
                              item.is_spicy ? 'Spicy' : null,
                              !item.is_available ? 'Sold out' : null,
                            ]
                              .filter(Boolean)
                              .join(' · ')}
                          </p>
                        ) : null}
                      </div>

                      <Thumb item={item} />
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
