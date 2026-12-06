import {
  BarChart3,
  Compass,
  HelpCircle,
  Home,
  Info,
  Settings,
  Star,
  Trophy,
  User,
  type LucideIcon,
} from 'lucide-react';
import type { MessageKey } from '@/locales/en';

export interface NavItem {
  to: string;
  labelKey: MessageKey;
  icon: LucideIcon;
  end?: boolean;
}

export const PRIMARY_NAV: NavItem[] = [
  { to: '/', labelKey: 'nav.home', icon: Home, end: true },
  { to: '/explore', labelKey: 'nav.explore', icon: Compass },
  { to: '/leaderboards', labelKey: 'nav.leaderboards', icon: Trophy },
  { to: '/statistics', labelKey: 'nav.statistics', icon: BarChart3 },
  { to: '/profile', labelKey: 'nav.profile', icon: User },
];

export const SECONDARY_NAV: NavItem[] = [
  { to: '/favorites', labelKey: 'nav.favorites', icon: Star },
  { to: '/settings', labelKey: 'nav.settings', icon: Settings },
  { to: '/help', labelKey: 'nav.help', icon: HelpCircle },
  { to: '/about', labelKey: 'nav.about', icon: Info },
];
