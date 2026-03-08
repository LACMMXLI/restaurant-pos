'use client';

import { useState, useCallback } from 'react';

interface ApiState<T> {
  data: T | null;
  loading: boolean;
  error: string | null;
}

export function useApi<T>() {
  const [state, setState] = useState<ApiState<T>>({
    data: null,
    loading: false,
    error: null,
  });

  const request = useCallback(async (
    url: string,
    options?: RequestInit
  ): Promise<{ success: boolean; data?: T; error?: string }> => {
    setState((prev) => ({ ...prev, loading: true, error: null }));

    try {
      const res = await fetch(url, {
        headers: { 'Content-Type': 'application/json', ...options?.headers },
        ...options,
      });

      const json = await res.json();

      if (res.ok) {
        setState({ data: json.data, loading: false, error: null });
        return { success: true, data: json.data };
      } else {
        setState({ data: null, loading: false, error: json.error });
        return { success: false, error: json.error };
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Network error';
      setState({ data: null, loading: false, error: message });
      return { success: false, error: message };
    }
  }, []);

  const get = useCallback((url: string) => request(url), [request]);

  const post = useCallback(
    (url: string, body: unknown) =>
      request(url, { method: 'POST', body: JSON.stringify(body) }),
    [request]
  );

  const put = useCallback(
    (url: string, body: unknown) =>
      request(url, { method: 'PUT', body: JSON.stringify(body) }),
    [request]
  );

  const patch = useCallback(
    (url: string, body: unknown) =>
      request(url, { method: 'PATCH', body: JSON.stringify(body) }),
    [request]
  );

  const del = useCallback((url: string) => request(url, { method: 'DELETE' }), [request]);

  return { ...state, get, post, put, patch, del, request };
}
