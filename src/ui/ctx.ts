import { createContext } from 'preact';
import { useContext } from 'preact/hooks';
import type { Lang } from '../core/format';
import { translate, type Key } from '../i18n/t';

export interface LangCtx { lang: Lang; t: (k: Key, v?: Record<string, string | number>) => string }

export const LangContext = createContext<LangCtx>({ lang: 'ne', t: (k, v) => translate('ne', k, v) });
export const useLang = () => useContext(LangContext);
