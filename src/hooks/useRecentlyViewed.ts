const KEY = 'recently-viewed-v1';
const MAX = 20;

export type RecentItem = {
  type: 'listing' | 'library';
  id: string;
  title: string;
  image?: string;
  price?: number | null;
  at: number;
};

export const getRecentlyViewed = (): RecentItem[] => {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? JSON.parse(raw) : [];
  } catch { return []; }
};

export const pushRecentlyViewed = (item: Omit<RecentItem, 'at'>) => {
  try {
    const list = getRecentlyViewed().filter(r => !(r.type === item.type && r.id === item.id));
    list.unshift({ ...item, at: Date.now() });
    localStorage.setItem(KEY, JSON.stringify(list.slice(0, MAX)));
  } catch {}
};

export const clearRecentlyViewed = () => {
  try { localStorage.removeItem(KEY); } catch {}
};
