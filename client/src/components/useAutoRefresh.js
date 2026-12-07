import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Loads data and keeps it fresh: reloads when `key` changes, when an order/expense
 * is saved anywhere in the app, when the window gets focus, and every 30 seconds.
 */
export function useAutoRefresh(loader, key) {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const loaderRef = useRef(loader);
  loaderRef.current = loader;

  const reload = useCallback(async () => {
    try {
      setData(await loaderRef.current());
      setError('');
    } catch (e) {
      setError(e.message);
    }
  }, []);

  useEffect(() => {
    setData(null);
    reload();
  }, [key, reload]);

  useEffect(() => {
    const id = setInterval(reload, 30000);
    window.addEventListener('pph:data-changed', reload);
    window.addEventListener('focus', reload);
    return () => {
      clearInterval(id);
      window.removeEventListener('pph:data-changed', reload);
      window.removeEventListener('focus', reload);
    };
  }, [reload]);

  return { data, error, reload };
}
