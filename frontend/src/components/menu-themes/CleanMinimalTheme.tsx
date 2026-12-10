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
      className="h-14 w-14 shrink-0 rounded-lg border border-white/10 object-cover"
    />
  );
}

export default function CleanMinimalTheme({
  restaurant,
  lang,
  accent,
  table,
  toolbar,
  filtered,
  onSelectItem,
}: MenuThemeProps) {
  const metaParts = [
    restaurant.tagline,
    restaurant.address,
    table ? `Table ${table}` : null,
  ].filter(Boolean);

  return (
    <div className="min-h-screen bg-[#0F172A] text-slate-100">
      <header className="mx-auto max-w-2xl border-b border-white/10 px-4 pb-5 pt-7 text-center">
        <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center overflow-hidden rounded-full border border-white/25 bg-white/5 text-lg font-light tracking-wider text-white">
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

        <h1 className="text-lg font-bold uppercase tracking-[0.18em] text-white">
          {restaurant.name}
        </h1>
        {metaParts.length > 0 ? (
          <p className="mt-1.5 text-xs text-slate-400">{metaParts.join(' · ')}</p>
        ) : null}
      </header>

      {toolbar}

      <main className="mx-auto max-w-2xl space-y-8 px-4 pb-24 pt-4">
        {filtered.length === 0 ? (
          <div className="border-y border-white/10 py-10 text-center text-sm text-slate-400">
            No dishes match your search or filters.
          </div>
        ) : (
          filtered.map(({ category, items }, catIndex) => {
            const catNum = String(catIndex + 1).padStart(2, '0');
            return (
              <section key={category.id}>
                <div className="mb-3 flex items-center justify-between border-b border-white/10 pb-2">
                  <h2 className="text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-300">
                    {catNum} — {categoryName(category, lang)} ({items.length})
                  </h2>
                </div>

                <ul className="divide-y divide-white/10">
                  {items.map((item, itemIndex) => {
                    const itemNum = String(itemIndex + 1).padStart(2, '0');
                    return (
                      <li key={item.id}>
                        <button
                          type="button"
                          onClick={() => onSelectItem(item)}
                          className={`flex w-full items-start justify-between gap-3 py-3.5 text-left transition ${
                            item.is_available ? 'hover:bg-white/[0.02]' : 'opacity-45'
                          }`}
                        >
                          <div className="flex min-w-0 flex-1 gap-2.5">
                            <span className="mt-0.5 shrink-0 font-mono text-[11px] text-slate-500">
                              {itemNum}
                            </span>
                            <div className="min-w-0 flex-1">
                              <p className="text-sm font-semibold text-white">
                                {itemName(item, lang)}
                              </p>
                              <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-slate-400">
                                {itemDescription(item, lang)}
                              </p>
                              <div className="mt-2 flex flex-wrap gap-1.5">
                                {item.is_fasting ? (
                                  <span className="rounded border border-white/15 px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wider text-slate-300">
                                    Fasting
                                  </span>
                                ) : null}
                                {item.is_popular ? (
                                  <span
                                    className="rounded border px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wider"
                                    style={{ borderColor: accent, color: accent }}
                                  >
                                    Popular
                                  </span>
                                ) : null}
                                {item.is_spicy ? (
                                  <span className="rounded border border-red-400/30 px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wider text-red-300">
                                    Spicy
                                  </span>
                                ) : null}
                                {!item.is_available ? (
                                  <span className="rounded border border-white/15 px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wider text-slate-400">
                                    Sold out
                                  </span>
                                ) : null}
                              </div>
                            </div>
                          </div>

                          <div className="flex shrink-0 flex-col items-end gap-2">
                            <span className="text-xs font-bold tabular-nums text-white">
                              {formatPrice(item.price, item.currency)}
                            </span>
                            <Thumb item={item} />
                          </div>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </section>
            );
          })
        )}
      </main>
    </div>
  );
}
