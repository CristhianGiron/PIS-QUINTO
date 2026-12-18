/*
 * @institucion   Universidad Nacional de Loja
 * @carrera       Pedagogía de las Ciencias Experimentales - Informática
 * @asignatura    Programación Web
 * @docente       Johnny H. Sánchez L.
 * @proyecto      Sistema de Gestión de Prácticas (SGP)
 * @estudiante    Cristhian Hipólito Girón Chamba (cristhian.giron@unl.edu.ec)
 * @file          SearchableSelect.jsx
 * @fecha         2026-12-07 11:08:36
 * @nota          Implementa el componente SearchableSelect de la interfaz del SGP.
 */

import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, ChevronDown } from 'lucide-react';
import { fieldClass, Select } from './FormControls';
import { getPortalRoot } from '../../utils/portal';

const normalize = value => String(value).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase();

// A single form control: short lists stay native; long lists use a searchable popup.
export function SearchableSelect({ options, value = '', onChange, placeholder = 'Seleccionar registro',
  searchPlaceholder = 'Buscar por nombre', emptyLabel = 'Sin seleccionar', searchThreshold = 6, disabled = false, required = false, id, name,
  className = '',
  'aria-label': label, 'aria-labelledby': labelledBy, 'aria-describedby': describedBy,
  'aria-invalid': invalid, emptyText = 'No hay opciones disponibles' }) {
  const generated = useId(), controlId = id || `sgp-choice-${generated}`, listId = `${controlId}-options`;
  const input = useRef(null), container = useRef(null), popup = useRef(null);
  const [open, setOpen] = useState(false), [query, setQuery] = useState(''), [activeIndex, setActiveIndex] = useState(-1);
  const [position, setPosition] = useState(null);
  const searchable = options.length > searchThreshold;
  const selected = options.find(option => String(option.value) === String(value));
  const matches = useMemo(() => options.filter(option => normalize(option.label).includes(normalize(query.trim()))), [options, query]);
  const choices = !required && !query ? [{ value: '', label: emptyLabel }, ...matches] : matches;
  const portal = container.current?.closest('[role="dialog"]') || getPortalRoot();
  const expanded = open && searchable && !disabled;

  useEffect(() => { setOpen(false); setQuery(''); }, [value, disabled]);
  useEffect(() => {
    input.current?.setCustomValidity(required && !disabled && !selected ? 'Selecciona una opción de la lista.' : '');
  }, [required, disabled, selected]);
  useEffect(() => {
    if (!expanded) return undefined;
    const outside = event => { if (!container.current?.contains(event.target) && !popup.current?.contains(event.target)) setOpen(false); };
    document.addEventListener('pointerdown', outside);
    return () => document.removeEventListener('pointerdown', outside);
  }, [expanded]);
  useLayoutEffect(() => {
    if (!expanded) { setPosition(null); return undefined; }
    function locate() {
      const rect = input.current?.getBoundingClientRect();
      if (!rect || rect.bottom < 0 || rect.top > window.innerHeight) { setOpen(false); return; }
      const inDialog = Boolean(input.current?.closest('[role="dialog"]'));
      const topbar = !inDialog ? document.querySelector('.sgp-app-topbar')?.getBoundingClientRect() : null;
      const safeTop = topbar && topbar.bottom > 0 && topbar.top <= 8 ? topbar.bottom + 8 : 8;
      const below = window.innerHeight - rect.bottom - 12, above = rect.top - safeTop;
      const up = below < 180 && above > below;
      setPosition({ position: 'fixed', zIndex: 25, left: Math.max(8, Math.min(rect.left, window.innerWidth - rect.width - 8)), width: Math.min(rect.width, window.innerWidth - 16),
        maxHeight: Math.max(60, Math.min(288, up ? above - 6 : below - 6)),
        ...(up ? { bottom: window.innerHeight - rect.top + 6 } : { top: Math.max(safeTop, rect.bottom + 6) }) });
    }
    locate();window.addEventListener('resize', locate);window.addEventListener('scroll', locate, true);
    return () => { window.removeEventListener('resize', locate);window.removeEventListener('scroll', locate, true); };
  }, [expanded]);
  useEffect(() => {
    if (expanded && activeIndex >= 0) popup.current?.querySelector(`[data-option-index="${activeIndex}"]`)?.scrollIntoView?.({ block: 'nearest' });
  }, [activeIndex, expanded, position?.top, position?.bottom]);

  function choose(option) { if (option.disabled) return;onChange(String(option.value));setOpen(false);setQuery(''); }
  function reveal() { setQuery('');setActiveIndex(choices.findIndex(option => String(option.value) === String(value)));setOpen(true); }
  function keyboard(event) {
    if (event.key === 'Escape' && expanded) { event.preventDefault();event.stopPropagation();setOpen(false);return; }
    if (event.key === 'Tab') { setOpen(false);return; }
    if (['ArrowDown','ArrowUp','Home','End'].includes(event.key)) {
      event.preventDefault();setOpen(true);
      setActiveIndex(index => event.key === 'Home' ? 0 : event.key === 'End' ? choices.length - 1
        : event.key === 'ArrowDown' ? Math.min(choices.length - 1, index + 1) : Math.max(0, index - 1));
    } else if (event.key === 'Enter' && expanded) {
      event.preventDefault();if (choices[activeIndex >= 0 ? activeIndex : 0]) choose(choices[activeIndex >= 0 ? activeIndex : 0]);
    }
  }
  if (!searchable) return <Select id={controlId} name={name} value={value ?? ''} disabled={disabled} required={required}
    className={className}
    aria-label={labelledBy ? undefined : label || placeholder} aria-labelledby={labelledBy} aria-describedby={describedBy} aria-invalid={invalid}
    onChange={event => onChange(event.target.value)}>
    <option value="">{placeholder}</option>{options.map(option => <option disabled={option.disabled} key={option.value} value={option.value}>{option.label}</option>)}
  </Select>;

  return <div ref={container} className={`relative min-w-0 ${className}`}>
    {name && <input type="hidden" name={name} value={value ?? ''} />}
    <input ref={input} id={controlId} role="combobox" type="text" autoComplete="off"
      className={`${fieldClass} pr-12`} disabled={disabled} value={expanded ? query : selected?.label || ''}
      placeholder={expanded ? searchPlaceholder : placeholder} aria-label={labelledBy ? undefined : label || placeholder}
      aria-labelledby={labelledBy} aria-describedby={describedBy} aria-invalid={invalid} aria-required={required || undefined}
      aria-expanded={expanded} aria-haspopup="listbox" aria-controls={expanded ? listId : undefined} aria-autocomplete="list"
      aria-activedescendant={expanded && choices[activeIndex] ? `${listId}-${activeIndex}` : undefined}
      onFocus={reveal} onClick={() => { if (!expanded) reveal(); }} onBlur={() => setOpen(false)} onKeyDown={keyboard}
      onChange={event => { setQuery(event.target.value);setActiveIndex(0);setOpen(true); }} />
    <button tabIndex={-1} type="button" disabled={disabled} aria-label="Mostrar opciones"
      className="absolute inset-y-0 right-0 grid w-11 place-items-center rounded-r-lg text-muted disabled:opacity-50"
      onMouseDown={event => event.preventDefault()} onClick={() => { input.current?.focus();if (expanded) setOpen(false);else reveal(); }}>
      <ChevronDown size={18} aria-hidden="true" />
    </button>
    {expanded && portal && position && createPortal(<div ref={popup} className="sgp-popover z-[100004] overflow-y-auto overscroll-contain border border-line bg-panel py-1 text-sm text-heading" style={position}>
      <ul id={listId} role="listbox" aria-label={label || placeholder}>
        {choices.map((option, index) => <li key={option.value} id={`${listId}-${index}`} role="option"
          aria-selected={String(option.value) === String(value)} data-option-index={index}
          aria-disabled={option.disabled || undefined}
          className={`flex min-h-11 items-start justify-between gap-2 px-3 py-2.5 [overflow-wrap:anywhere] ${option.disabled ? 'cursor-not-allowed opacity-50' : 'cursor-pointer'} ${index === activeIndex ? 'bg-primary-soft' : !option.disabled ? 'hover:bg-panel-soft' : ''}`}
          onMouseDown={event => event.preventDefault()} onPointerMove={() => !option.disabled && setActiveIndex(index)} onClick={() => choose(option)}>
          <span translate={option.value === '' ? undefined : 'no'}>{option.label}</span>
          {String(option.value) === String(value) && <Check size={16} className="mt-0.5 shrink-0 text-primary" aria-hidden="true" />}
        </li>)}
      </ul>
      {!choices.length && <p role="status" className="px-3 py-3 text-muted">{query ? 'No hay coincidencias.' : emptyText}</p>}
    </div>, portal)}
  </div>;
}
SearchableSelect.fieldControl = true;
