import { useI18n } from '../i18n/I18nProvider';
import { LANGS, type Lang } from '../i18n/messages';

const LANG_NAMES: Record<Lang, string> = { es: 'Español', en: 'English' };

interface LanguageToggleProps {
  /** "dark" para usarlo sobre las bandas oscuras (hero, encabezado). */
  tone?: 'light' | 'dark';
}

export function LanguageToggle({ tone = 'light' }: LanguageToggleProps) {
  const { lang, m, setLang } = useI18n();
  const dark = tone === 'dark';

  return (
    <div
      role="group"
      aria-label={m.common.language}
      className={`inline-flex items-center p-[3px] rounded-full border ${
        dark
          ? 'bg-white/5 border-white/15'
          : 'bg-light-surface-container-low border-light-outline-variant'
      }`}
    >
      {LANGS.map((option) => {
        const selected = option === lang;
        return (
          <button
            key={option}
            type="button"
            lang={option}
            aria-pressed={selected}
            aria-label={LANG_NAMES[option]}
            title={LANG_NAMES[option]}
            onClick={() => setLang(option)}
            className={`px-gutter-sm py-[3px] rounded-full font-mono text-mono-sm uppercase transition-colors duration-state-change ${
              selected
                ? dark
                  ? 'bg-on-ink text-ink'
                  : 'bg-light-primary text-light-on-primary'
                : dark
                  ? 'text-on-ink-muted hover:text-on-ink'
                  : 'text-light-on-surface-variant hover:text-light-on-surface'
            }`}
          >
            {option}
          </button>
        );
      })}
    </div>
  );
}
