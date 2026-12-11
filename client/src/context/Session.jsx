import { createContext, useContext, useEffect, useRef, useState } from 'react';
import { api, tokenKey } from '../services/api.js';
const Context = createContext(null);
export const useSession = () => useContext(Context);

export function Session({ children }) {
  const [user, setUser] = useState(null);
  const [pending, setPending] = useState(Boolean(sessionStorage.getItem(tokenKey)));
  const [notice, setNotice] = useState(null);
  const timer = useRef();
  const toast = (text, error = false) => {
    clearTimeout(timer.current);
    setNotice({ text, error });
    timer.current = setTimeout(() => setNotice(null), 4500);
  };
  useEffect(() => {
    const expired = () => { setUser(null); toast('Your session ended. Please sign in again.', true); };
    window.addEventListener('incidentops:expired', expired);
    if (sessionStorage.getItem(tokenKey)) api.get('/auth/me').then(setUser).catch(error => toast(error.message, true)).finally(() => setPending(false));
    return () => { clearTimeout(timer.current); window.removeEventListener('incidentops:expired', expired); };
  }, []);
  async function enter(mode, fields) {
    const result = await api.post('/auth/' + mode, fields);
    sessionStorage.setItem(tokenKey, result.token);
    setUser(result.user);
  }
  async function logout() {
    try { await api.post('/auth/logout'); }
    catch (error) { toast(error.message, true); }
    finally { sessionStorage.removeItem(tokenKey); setUser(null); }
  }
  return <Context.Provider value={{ user, pending, enter, logout, toast }}>
    {children}
    {notice && <div role={notice.error ? 'alert' : 'status'} className={'toast ' + (notice.error ? 'error' : '')}>{notice.text}</div>}
  </Context.Provider>;
}
