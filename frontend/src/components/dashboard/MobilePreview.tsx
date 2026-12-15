import { useMemo } from 'react';
import { Leaf, Search } from 'lucide-react';
import type { Category, GroupedCategory, MenuItem, Restaurant } from '../../types';
import { getTheme, readableText, withAlpha } from '../../themes/themes';
import { ThemeRenderer } from '../menu-themes/PublicMenuShell';

function cat(id: string, en: string, am: string, om: string): Category {
  return {
    id,
    name_en: en,
    name_am: am,
    name_om: om,
    sort_order: 0,
    is_visible: true,
  };
}

function dish(
  id: string,
  category_id: string,
  en: string,
  am: string,
  om: string,
  desc: string,
  price: number,
  flags: Partial<Pick<MenuItem, 'is_fasting' | 'is_spicy' | 'is_popular' | 'is_available'>> = {},
): MenuItem {
  return {
    id,
    category_id,
    name_en: en,
    name_am: am,
    name_om: om,
    description_en: desc,
    description_am: null,
    description_om: null,
    price,
    currency: 'ETB',
    image_url: null,
    is_fasting: false,
    is_spicy: false,
    is_popular: false,
    is_available: true,
    sort_order: 0,
    ...flags,
  };
}

export default function MobilePreview({ restaurant }: { restaurant: Restaurant }) {
  const theme = getTheme(restaurant.theme_id);
  const accent = restaurant.accent_color || theme.accent;
  const accentText = readableText(accent);
  const isDark = theme.id === 'midnight-dark';

  const grouped = useMemo<GroupedCategory[]>(() => {
    const starters = cat('c1', 'Starters', 'ቀዳሚ ምግቦች', 'Nyaata jalqabaa');
    const mains = cat('c2', 'Main dishes', 'ዋና ምግቦች', 'Nyaata guddaa');
    const drinks = cat('c3', 'Drinks', 'መጠጦች', 'Dhugaatii');

    return [
      {
        category: starters,
        items: [
          dish('i1', 'c1', 'Sambusa', 'ሳምቡሳ', 'Sambuusa', 'Crispy pastry filled with spiced lentils.', 60, {
            is_popular: true,
            is_fasting: true,
          }),
          dish('i2', 'c1', 'Azifa', 'አዚፋ', 'Aziifa', 'Chilled green lentil salad with mustard.', 120, {
            is_fasting: true,
          }),
        ],
      },
      {
        category: mains,
        items: [
          dish('i3', 'c2', 'Doro Wat', 'ዶሮ ወጥ', 'Doro Waatii', 'Slow-cooked chicken in spicy berbere sauce.', 480, {
            is_spicy: true,
            is_popular: true,
          }),
          dish('i4', 'c2', 'Kitfo', 'ክትፎ', 'KitfOO', 'Minced beef with mitmita and clarified butter.', 420, {
            is_spicy: true,
          }),
          dish('i5', 'c2', 'Shiro', 'ሽሮ', 'Shiroo', 'Chickpea stew simmered with garlic and onion.', 180, {
            is_fasting: true,
          }),
        ],
      },
      {
        category: drinks,
        items: [
          dish('i6', 'c3', 'Ethiopian Coffee', 'ቡና', 'Buna', 'Freshly roasted and brewed jebena coffee.', 60),
          dish('i7', 'c3', 'Fresh Juice', 'ጭማቂ', 'Cuunfaa', 'Seasonal fruit juice, served chilled.', 80),
        ],
      },
    ];
  }, []);

  const toolbar = (
    <div className="space-y-2">
      <div
        className={`flex items-center gap-2 rounded-full px-3 py-2 ${
          isDark ? 'bg-white/10 text-slate-400' : 'bg-black/5 text-stone-400'
        }`}
      >
        <Search size={13} />
        <span className="text-[11px]">Search dishes…</span>
      </div>
      <div className="flex gap-1.5 overflow-hidden">
        <span
          className="rounded-full px-2.5 py-1 text-[10px] font-semibold text-black"
          style={{ background: accent, color: accentText }}
        >
          All
        </span>
        {grouped.map(({ category }) => (
          <span
            key={category.id}
            className={`rounded-full px-2.5 py-1 text-[10px] font-semibold ${
              isDark ? 'bg-white/10 text-slate-300' : 'bg-black/5 text-stone-500'
            }`}
          >
            {category.name_en}
          </span>
        ))}
        <span
          className="inline-flex items-center gap-0.5 rounded-full px-2 py-1 text-[10px] font-semibold"
          style={{ background: withAlpha('#10b981', 0.18), color: '#059669' }}
        >
          <Leaf size={9} />
        </span>
      </div>
    </div>
  );

  return (
    <div className="flex flex-col items-center">
      <div className="h-[530px] w-[316px] overflow-hidden">
        <div className="relative w-[395px] origin-top-left scale-[0.8] rounded-[2.6rem] border-[10px] border-slate-900 bg-slate-900 shadow-2xl">
          <div className="absolute left-1/2 top-2 z-20 h-1.5 w-16 -translate-x-1/2 rounded-full bg-slate-700" />
          <div className="h-[640px] w-[375px] overflow-y-auto rounded-[1.8rem] no-scrollbar">
            <ThemeRenderer
              themeId={theme.id}
              restaurant={restaurant}
              lang={restaurant.default_lang || 'en'}
              accent={accent}
              table="12"
              toolbar={toolbar}
              filtered={grouped}
              onSelectItem={() => undefined}
            />
          </div>
        </div>
      </div>
      <p className="mt-2 text-[11px] font-medium text-slate-400">Live mobile preview</p>
    </div>
  );
}
