import { useI18n } from '../i18n/I18nProvider';
import { LANGS, type Lang } from '../i18n/messages';

const LANG_NAMES: Record<Lang, string> = { es: 'Español', en: 'English' };

export function LanguageToggle() {
  const { lang, m, setLang } = useI18n();

  return (
    <div
      role="group"
      aria-label={m.common.language}
      className="inline-flex items-center p-[2px] rounded-full bg-light-surface-container-low border border-light-outline-variant"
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
            className={`px-gutter-sm py-[2px] rounded-full font-mono text-mono-sm uppercase transition-colors duration-state-change ${
              selected
                ? 'bg-light-primary text-light-on-primary'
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
