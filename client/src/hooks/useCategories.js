import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import api from '../services/api.js';
import { CATEGORY_SCOPE_COLORS } from '../constants/index.js';

const HEX_COLOR = /^#[0-9a-fA-F]{6}$/;

export function normalizeHex(color, fallback = CATEGORY_SCOPE_COLORS.GENERAL) {
  return HEX_COLOR.test(color || '') ? color : fallback;
}

export function useCategories() {
  const query = useQuery({
    queryKey: ['categories'],
    queryFn: async () => (await api.get('/categories')).data.data || [],
    staleTime: 5 * 60 * 1000,
  });

  const categories = useMemo(
    () =>
      (query.data || []).map((c) => ({
        ...c,
        color: CATEGORY_SCOPE_COLORS[c.scope] || CATEGORY_SCOPE_COLORS.GENERAL,
      })),
    [query.data]
  );

  const colorMap = useMemo(() => {
    const map = new Map();
    categories.forEach((c) => {
      if (c?.name) map.set(c.name.toLowerCase(), normalizeHex(c.color));
    });
    return map;
  }, [categories]);

  const getCategoryColor = (name, fallback = CATEGORY_SCOPE_COLORS.GENERAL) => {
    if (!name) return fallback;
    return colorMap.get(String(name).toLowerCase()) || fallback;
  };

  // Strictly match each module's scope (+ shared GENERAL categories) from MongoDB
  const communityCategories = useMemo(
    () => categories.filter((c) => c.scope === 'COMMUNITY' || c.scope === 'GENERAL'),
    [categories]
  );

  const postCategories = useMemo(() => {
    const names = categories
      .filter((c) => c.scope === 'POST' || c.scope === 'GENERAL')
      .map((c) => c.name);
    return names.length > 0 ? [...new Set(names)] : ['General'];
  }, [categories]);

  const eventCategories = useMemo(() => {
    const names = categories
      .filter((c) => c.scope === 'EVENT' || c.scope === 'GENERAL')
      .map((c) => c.name);
    return names.length > 0 ? [...new Set(names)] : ['General'];
  }, [categories]);

  return {
    ...query,
    categories,
    communityCategories,
    postCategories,
    eventCategories,
    getCategoryColor,
  };
}
