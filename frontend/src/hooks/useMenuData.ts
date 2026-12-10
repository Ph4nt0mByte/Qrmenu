import { useCallback, useEffect, useState } from 'react';
import { ApiError, api } from '../api/client';
import type { PublicMenuResponse } from '../types';

interface UseMenuDataResult {
  data: PublicMenuResponse | null;
  loading: boolean;
  error: string | null;
  status: number | null;
  reload: () => void;
}

export function useMenuData(slug: string | undefined): UseMenuDataResult {
  const [data, setData] = useState<PublicMenuResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<number | null>(null);
  const [nonce, setNonce] = useState(0);

  const reload = useCallback(() => setNonce((n) => n + 1), []);

  useEffect(() => {
    if (!slug) {
      setLoading(false);
      setError('Menu not found');
      setStatus(404);
      return;
    }

    let cancelled = false;
    setLoading(true);
    setError(null);
    setStatus(null);

    api.public
      .getMenu(slug)
      .then((res) => {
        if (cancelled) return;
        setData(res);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setData(null);
        if (err instanceof ApiError) {
          setStatus(err.status);
          setError(err.message);
        } else {
          setError(err instanceof Error ? err.message : 'Something went wrong');
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [slug, nonce]);

  return { data, loading, error, status, reload };
}
