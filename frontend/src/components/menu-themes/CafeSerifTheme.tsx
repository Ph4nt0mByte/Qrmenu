import { assetUrl } from '../../api/client';
import type { MenuItem } from '../../types';
import {
  categoryName,
  formatPrice,
  itemName,
  type MenuThemeProps,
} from '../../themes/themes';

function ItemTag({ item }: { item: MenuItem }) {
  if (item.is_fasting) return <>Plant-Based</>;
  if (item.is_popular) return <>Best Seller</>;
  if (item.is_spicy) return <>Spicy</>;
  if (!item.is_available) return <>Sold out</>;
  return null;
}

function CardImage({ item, lang }: { item: MenuItem; lang: MenuThemeProps['lang'] }) {
  const src = assetUrl(item.image_url);
  if (src) {
    return (
      <div className="aspect-[4/3] w-full overflow-hidden bg-stone-100">
        <img
          src={src}
          alt={item.name_en}
          loading="lazy"
          className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.03]"
        />
      </div>
    );
  }
  return (
    <div className="flex aspect-[4/3] w-full items-center justify-center bg-[#F1EDE5]">
      <span className="font-serif text-4xl text-stone-300">
        {itemName(item, lang).charAt(0)}
      </span>
    </div>
  );
}

export default function CafeSerifTheme({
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
    <div className="min-h-screen bg-[#FAF8F3] text-[#1C1A17]">
      <div
        data-sticky-header
        className="sticky top-0 z-30 border-b border-[#E7E1D6] bg-[#FAF8F3]/95 backdrop-blur"
      >
        <header className="mx-auto flex max-w-2xl items-center gap-3 px-4 pb-3 pt-5">
          <div className="min-w-0 flex-1">
            <h1 className="truncate font-serif text-[24px] font-semibold uppercase leading-none tracking-[0.08em] text-[#1C1A17]">
              {restaurant.name}
            </h1>
            {subtitleParts.length > 0 ? (
              <p className="mt-1.5 truncate text-[10px] uppercase tracking-[0.14em] text-stone-500">
                {subtitleParts.join(' · ')}
              </p>
            ) : null}
            {table ? (
              <p className="mt-1 text-[10px] font-semibold uppercase tracking-[0.14em]" style={{ color: accent }}>
                Table {table}
              </p>
            ) : null}
          </div>

          <div
            className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-full border bg-white"
            style={{ borderColor: `${accent}66` }}
          >
            {restaurant.logo_url ? (
              <img
                src={assetUrl(restaurant.logo_url)}
                alt={`${restaurant.name} logo`}
                className="h-full w-full object-cover"
              />
            ) : (
              <span className="font-serif text-xl italic" style={{ color: accent }}>
                {restaurant.name.charAt(0).toUpperCase()}
              </span>
            )}
          </div>
        </header>

        {toolbar}
      </div>

      <main className="mx-auto max-w-2xl px-4 pb-24 pt-4">
        {filtered.length === 0 ? (
          <div className="rounded-xl border border-dashed border-stone-300 bg-white/60 p-8 text-center font-serif text-sm text-stone-500">
            No dishes match your search or filters.
          </div>
        ) : (
          <div className="space-y-7">
            {filtered.map(({ category, items }) => (
              <section key={category.id} data-category-section={category.id}>
                <h2 className="mb-3 font-serif text-[20px] font-semibold leading-tight text-[#1C1A17]">
                  {categoryName(category, lang)}{' '}
                  <span className="text-[15px] font-normal text-stone-400">({items.length})</span>
                </h2>

                <div className="grid grid-cols-2 gap-3">
                  {items.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => onSelectItem(item)}
                      className={`group flex flex-col overflow-hidden rounded-xl bg-white text-left shadow-[0_2px_10px_rgba(28,26,23,0.05)] ring-1 ring-stone-200/70 transition active:scale-[0.98] ${
                        item.is_available ? 'hover:shadow-md' : 'opacity-55'
                      }`}
                    >
                      <CardImage item={item} lang={lang} />

                      <div className="flex flex-1 flex-col p-2.5">
                        <p className="line-clamp-1 text-[13px] font-bold text-[#1C1A17]">
                          {itemName(item, lang)}
                        </p>
                        <div className="mt-1 flex items-end justify-between gap-2">
                          <div className="min-w-0">
                            <p className="text-[11px] font-semibold tabular-nums text-stone-800">
                              {formatPrice(item.price, item.currency)}
                            </p>
                            <p className="truncate text-[10px]" style={{ color: accent }}>
                              <ItemTag item={item} />
                            </p>
                          </div>
                          <span className="shrink-0 rounded-full border border-stone-300 px-2 py-0.5 text-[10px] font-semibold text-stone-700">
                            View
                          </span>
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              </section>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
