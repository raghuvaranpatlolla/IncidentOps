import { useEffect, useState } from 'react';
import { api } from '../services/api.js';

export function useResource(path) {
  const [version, setVersion] = useState(0);
  const [state, setState] = useState({});
  useEffect(() => {
    if (!path) return;
    const controller = new AbortController();
    api.get(path, { signal: controller.signal }).then(
      data => { if (!controller.signal.aborted) setState({ path, version, data }); },
      error => { if (!controller.signal.aborted) setState({ path, version, error: error.message }); },
    );
    return () => controller.abort();
  }, [path, version]);
  const reload = () => setVersion(value => value + 1);
  return state.path === path && state.version === version ? { ...state, reload } : { loading: Boolean(path), reload };
}
