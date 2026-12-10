import { useCallback, useEffect, useState } from 'react';
import { failureText } from '@/lib/api';

type State<T> = { data: T | null; error: string | null };

export function useApiData<T>(load: () => Promise<T>) {
  const [state, setState] = useState<State<T>>({ data: null, error: null });

  useEffect(() => {
    let live = true;
    load().then(
      data => {
        if (live) setState({ data, error: null });
      },
      err => {
        if (live) setState({ data: null, error: failureText(err) });
      },
    );
    return () => {
      live = false;
    };
  }, [load]);

  const update = useCallback((change: (data: T) => T) => {
    setState(s => (s.data === null ? s : { ...s, data: change(s.data) }));
  }, []);

  return { ...state, loading: state.data === null && state.error === null, update };
}
