/*
 * @institucion   Universidad Nacional de Loja
 * @carrera       Pedagogía de las Ciencias Experimentales - Informática
 * @asignatura    Programación Web
 * @docente       Johnny H. Sánchez L.
 * @proyecto      Sistema de Gestión de Prácticas (SGP)
 * @estudiante    Cristhian Hipólito Girón Chamba (cristhian.giron@unl.edu.ec)
 * @file          LanguageSelector.jsx
 * @fecha         2026-12-06 22:13:04
 * @nota          Implementa el componente LanguageSelector de la interfaz del SGP.
 */

import { fieldClass } from './FormControls';
import { SUPPORTED_LANGUAGES, useLanguage } from '../../contexts/LanguageContext';

export function LanguageSelector({ className = '' }) {
  const { language, setLanguage, t } = useLanguage();

  return (
    <label className={`flex items-center gap-2 ${className}`}>
      <span className="sr-only">{t('language.selector')}</span>
      <select
        aria-label={t('language.selector')}
        className={`${fieldClass} !w-auto max-w-[7.5rem]`}
        value={language}
        onChange={(event) => setLanguage(event.target.value)}
      >
        {SUPPORTED_LANGUAGES.map((item) => (
          <option key={item.code} value={item.code}>
            {item.label}
          </option>
        ))}
      </select>
    </label>
  );
}
