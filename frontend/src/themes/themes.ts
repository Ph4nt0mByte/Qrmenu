import type { ReactNode } from 'react';
import type { Category, GroupedCategory, Lang, MenuItem, Restaurant, ThemeId } from '../types';

export interface MenuThemeProps {
  restaurant: Restaurant;
  lang: Lang;
  accent: string;
  table?: string | null;
  toolbar: ReactNode;
  filtered: GroupedCategory[];
  onSelectItem: (item: MenuItem) => void;
}

export interface ThemeDefinition {
  id: ThemeId;
  name: string;
  description: string;
  accent: string;
  swatches: string[];
  previewBg: string;
  previewFg: string;
  /** True for themes that render on a dark canvas. */
  dark?: boolean;
}

export const THEMES: ThemeDefinition[] = [
  {
    id: 'midnight-dark',
    name: 'Midnight Dark',
    description: 'Moody charcoal canvas with glowing accent details.',
    accent: '#F59E0B',
    swatches: ['#F59E0B', '#0F172A', '#1F2937', '#E5E7EB'],
    previewBg: '#0f0f10',
    previewFg: '#f8fafc',
    dark: true,
  },
  {
    id: 'clean-minimal',
    name: 'Clean Minimal',
    description: 'Bright, airy and typography-first with quiet lines.',
    accent: '#111827',
    swatches: ['#111827', '#FFFFFF', '#E5E7EB', '#6B7280'],
    previewBg: '#ffffff',
    previewFg: '#111827',
  },
  {
    id: 'photo-grid',
    name: 'Photo Grid',
    description: 'Appetite-driven two-column image cards.',
    accent: '#F97316',
    swatches: ['#F97316', '#111827', '#FED7AA', '#F9FAFB'],
    previewBg: '#F4F4F5',
    previewFg: '#18181b',
  },
  {
    id: 'classic-editorial',
    name: 'Classic Editorial',
    description: 'Elegant serif typography on warm paper tones.',
    accent: '#8B5E34',
    swatches: ['#8B5E34', '#FAF6EF', '#3F3A34', '#D6C7B0'],
    previewBg: '#faf6ef',
    previewFg: '#3f3a34',
  },
  {
    id: 'vibrant-local',
    name: 'Vibrant Local',
    description: 'Bold gradients, rounded cards and playful energy.',
    accent: '#16A34A',
    swatches: ['#16A34A', '#F43F5E', '#FACC15', '#0EA5E9'],
    previewBg: '#fff7ed',
    previewFg: '#1c1917',
  },
  {
    id: 'ember-grill',
    name: 'Ember Grill',
    description: 'Charcoal photo banners with fiery orange accents.',
    accent: '#F97316',
    swatches: ['#F97316', '#18181B', '#27272A', '#F4F4F5'],
    previewBg: '#141416',
    previewFg: '#f8fafc',
    dark: true,
  },
  {
    id: 'cafe-serif',
    name: 'Cafe Serif',
    description: 'Quiet serif typography with an airy two-column grid.',
    accent: '#B45309',
    swatches: ['#B45309', '#FAF8F3', '#1C1A17', '#D6CFC2'],
    previewBg: '#faf8f3',
    previewFg: '#1c1a17',
  },
  {
    id: 'terracotta',
    name: 'Terracotta',
    description: 'Warm clay tones, soft cards and right-side thumbnails.',
    accent: '#DE7356',
    swatches: ['#DE7356', '#FBF6F0', '#2A1F1A', '#F1E4DA'],
    previewBg: '#fbf6f0',
    previewFg: '#2a1f1a',
  },
  {
    id: 'night-bite',
    name: 'Night Bite',
    description: 'Near-black list cards with blazing orange actions.',
    accent: '#EA580C',
    swatches: ['#EA580C', '#18181B', '#232327', '#E4E4E7'],
    previewBg: '#18181b',
    previewFg: '#f4f4f5',
    dark: true,
  },
  {
    id: 'emerald-gold',
    name: 'Emerald Gold',
    description: 'Deep forest green with gold rules and serif headings.',
    accent: '#D4A94A',
    swatches: ['#D4A94A', '#0E2A22', '#133228', '#F5EFD8'],
    previewBg: '#0e2a22',
    previewFg: '#f5efd8',
    dark: true,
  },
  {
    id: 'warm-bistro',
    name: 'Warm Bistro',
    description: 'Cream cards, serif brand header and cozy orange accents.',
    accent: '#D9541E',
    swatches: ['#D9541E', '#FDFAF5', '#3A2317', '#F3DFC8'],
    previewBg: '#fdfaf5',
    previewFg: '#2a1b12',
  },
  {
    id: 'amber-noir',
    name: 'Amber Noir',
    description: 'Dark smoky cards with a warm amber glow and orange actions.',
    accent: '#F97316',
    swatches: ['#F97316', '#12100E', '#1B1815', '#F5F1EA'],
    previewBg: '#12100e',
    previewFg: '#f5f1ea',
    dark: true,
  },
];

export function getTheme(id: string | null | undefined): ThemeDefinition {
  return THEMES.find((theme) => theme.id === id) ?? THEMES[0];
}

export function categoryName(category: Category, lang: Lang): string {
  if (lang === 'am') return category.name_am || category.name_en;
  if (lang === 'om') return category.name_om || category.name_en;
  return category.name_en;
}

export function itemName(item: MenuItem, lang: Lang): string {
  if (lang === 'am') return item.name_am || item.name_en;
  if (lang === 'om') return item.name_om || item.name_en;
  return item.name_en;
}

export function itemDescription(item: MenuItem, lang: Lang): string {
  if (lang === 'am') return item.description_am || item.description_en || '';
  if (lang === 'om') return item.description_om || item.description_en || '';
  return item.description_en || '';
}

export function formatPrice(price: string | number, currency = 'ETB'): string {
  const value = typeof price === 'number' ? price : Number.parseFloat(price);
  const safe = Number.isFinite(value) ? value : 0;
  return `${currency} ${safe.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function withAlpha(hex: string, alpha: number): string {
  const clean = hex.replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean;
  const r = Number.parseInt(full.slice(0, 2), 16) || 0;
  const g = Number.parseInt(full.slice(2, 4), 16) || 0;
  const b = Number.parseInt(full.slice(4, 6), 16) || 0;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

/**
 * Picks black or white text for a background accent so custom theme colours
 * can never produce unreadable labels.
 */
export function readableText(hex: string): '#0C0A09' | '#FFFFFF' {
  const clean = hex.replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean;
  const channel = (start: number) => {
    const value = (Number.parseInt(full.slice(start, start + 2), 16) || 0) / 255;
    return value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  };
  const luminance = 0.2126 * channel(0) + 0.7152 * channel(2) + 0.0722 * channel(4);
  return luminance > 0.45 ? '#0C0A09' : '#FFFFFF';
}

export const LANGUAGES: { id: Lang; label: string }[] = [
  { id: 'en', label: 'English' },
  { id: 'am', label: 'አማርኛ' },
  { id: 'om', label: 'Afaan Oromoo' },
];
