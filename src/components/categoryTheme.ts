/**
 * Verified DESIGN_SYSTEM category token styling & icon helpers.
 * Strictly obeys contrast rules (no white on orange, no lime on white, no blue small text on dark).
 */

import {
  BookOpen,
  Briefcase,
  Calendar,
  Coffee,
  Dumbbell,
  Heart,
  Home,
  Sparkles,
  type LucideIcon,
} from 'lucide-react';
import type { CategoryColorToken } from '../domain/types';

export const CATEGORY_COLOR_TOKENS: readonly CategoryColorToken[] = [
  'blue',
  'orange',
  'lime',
  'brown',
];

export const CATEGORY_STYLE_MAP: Record<
  CategoryColorToken,
  { dot: string; tintSurface: string; ringColor: string }
> = {
  blue: {
    dot: 'bg-[#0047FF] dark:bg-[#8EA7FF]',
    tintSurface: 'bg-[var(--yompaa-tint-blue)]',
    ringColor: 'ring-[#0047FF] dark:ring-[#8EA7FF]',
  },
  orange: {
    dot: 'bg-[#FF7800]',
    tintSurface: 'bg-[var(--yompaa-tint-orange)]',
    ringColor: 'ring-[#FF7800]',
  },
  lime: {
    dot: 'bg-[#7BA800] dark:bg-[#BBF500]',
    tintSurface: 'bg-[var(--yompaa-tint-lime)]',
    ringColor: 'ring-[#7BA800] dark:ring-[#BBF500]',
  },
  brown: {
    dot: 'bg-[#925B38] dark:bg-[#C9946F]',
    tintSurface: 'bg-[var(--yompaa-tint-brown)]',
    ringColor: 'ring-[#925B38] dark:ring-[#C9946F]',
  },
};

export const CATEGORY_ICONS: ReadonlyArray<{ id: string; Icon: LucideIcon }> = [
  { id: 'briefcase', Icon: Briefcase },
  { id: 'heart', Icon: Heart },
  { id: 'coffee', Icon: Coffee },
  { id: 'book', Icon: BookOpen },
  { id: 'dumbbell', Icon: Dumbbell },
  { id: 'home', Icon: Home },
  { id: 'calendar', Icon: Calendar },
  { id: 'sparkles', Icon: Sparkles },
];

export function getCategoryIcon(iconId?: string): LucideIcon {
  const found = CATEGORY_ICONS.find((entry) => entry.id === iconId);
  return found ? found.Icon : Calendar;
}
