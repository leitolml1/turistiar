import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import {
  getCurrentLang,
  getMessages,
  setCurrentLang,
  type Lang,
  type Messages,
} from './messages';

interface I18nContextValue {
  lang: Lang;
  m: Messages;
  setLang: (lang: Lang) => void;
}

const I18nContext = createContext<I18nContextValue | null>(null);

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(getCurrentLang);

  const setLang = useCallback((next: Lang) => {
    setCurrentLang(next);
    setLangState(next);
  }, []);

  useEffect(() => {
    const m = getMessages(lang);
    document.documentElement.lang = lang;
    document.title = m.meta.title;
    document
      .querySelector('meta[name="description"]')
      ?.setAttribute('content', m.meta.description);
  }, [lang]);

  const value = useMemo(() => ({ lang, m: getMessages(lang), setLang }), [lang, setLang]);

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nContextValue {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error('useI18n debe usarse dentro de <I18nProvider>.');
  return ctx;
}
