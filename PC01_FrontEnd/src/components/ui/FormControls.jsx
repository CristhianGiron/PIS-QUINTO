/*
 * @institucion   Universidad Nacional de Loja
 * @carrera       Pedagogía de las Ciencias Experimentales - Informática
 * @asignatura    Programación Web
 * @docente       Johnny H. Sánchez L.
 * @proyecto      Sistema de Gestión de Prácticas (SGP)
 * @estudiante    Cristhian Hipólito Girón Chamba (cristhian.giron@unl.edu.ec)
 * @file          FormControls.jsx
 * @fecha         2026-11-09 11:08:16
 * @nota          Implementa el componente FormControls de la interfaz del SGP.
 */

import { Children, cloneElement, isValidElement, useEffect, useId, useState } from 'react';
import { useFormFeedback } from './FormFeedback';
import { IconButton } from './IconButton';
import { Eye, EyeOff, FileText, UploadCloud } from 'lucide-react';

const labelClass =
  'mb-2 block text-sm font-medium text-heading';

export const fieldClass =
  'sgp-form-control min-h-11 w-full rounded-[var(--sgp-radius-control)] border border-field-border bg-field px-3.5 py-2.5 text-sm text-heading outline-none transition-[background-color,border-color,box-shadow] placeholder:text-muted hover:border-line-strong focus:border-primary-strong focus:ring-4 focus:ring-focus-soft disabled:cursor-not-allowed disabled:bg-panel-soft disabled:text-muted dark:border-line dark:bg-page dark:text-heading dark:placeholder:text-muted dark:hover:border-line-strong dark:focus:border-info dark:focus:ring-focus-soft';

function cx(...classes) {
  return classes.filter(Boolean).join(' ');
}

export function Field({ label, children, className = '', name, error, hint }) {
  const generated = useId();
  const feedback = useFormFeedback();
  const items = Children.toArray(children);
  const single = items.length === 1 && isValidElement(items[0]) ? items[0] : null;
  const fieldName = name || single?.props.name;
  const message = error || feedback?.errors?.[fieldName];
  const id = single?.props.id || (fieldName && feedback ? feedback.idFor(fieldName) : `sgp-control-${generated}`);
  const labelId = `${id}-label`, errorId = `${id}-error`, hintId = `${id}-hint`;
  const associated = canUseImplicitLabel(children) || Boolean(single?.type?.fieldControl);
  const described = [single?.props['aria-describedby'], hint && hintId, message && errorId].filter(Boolean).join(' ') || undefined;
  return <div className={`block ${className}`} data-field-name={fieldName}>
    {associated ? <label id={labelId} htmlFor={id} className={`block ${labelClass}`}>{label}</label> : <span id={labelId} className={`block ${labelClass}`}>{label}</span>}
    {hint && <p id={hintId} className="mb-2 text-sm text-muted">{hint}</p>}
    {associated ? cloneElement(single, {id,name:fieldName,'aria-labelledby':labelId,'aria-describedby':described,'aria-invalid':message ? true : single.props['aria-invalid']}) : children}
    {message && <p id={errorId} className="mt-2 text-sm text-danger-strong">{message}</p>}
  </div>;
}

export function Input({ className = '', ...props }) {
  return <input className={cx(fieldClass, className)} {...props} />;
}

export function PasswordInput({ className = '', ...props }) {
  const [visible, setVisible] = useState(false);
  const Icon = visible ? EyeOff : Eye;

  return (
    <div className="relative">
      <input
        className={cx(fieldClass, 'pr-14', className)}
        type={visible ? 'text' : 'password'}
        {...props}
      />
      <IconButton label={visible ? 'Ocultar contraseña' : 'Ver contraseña'} icon={Icon}
        className="absolute right-2 top-1/2 -translate-y-1/2"
        onClick={() => setVisible((current) => !current)} />
    </div>
  );
}

export function Select({ children, className = '', ...props }) {
  return (
    <select className={cx(fieldClass, className)} {...props}>
      {children}
    </select>
  );
}

export function Textarea({ className = '', ...props }) {
  return <textarea className={cx(fieldClass, 'min-h-28 resize-y', className)} {...props} />;
}

export function FileInput({ className = '', type = 'file', ...props }) {
  const generatedId = useId();
  const id = props.id || generatedId;
  const normalizedProps = { ...props, id };
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState('');
  useEffect(() => {
    if (!file || !file.type?.startsWith('image/')) { setPreview(''); return undefined; }
    const url = URL.createObjectURL(file); setPreview(url); return () => URL.revokeObjectURL(url);
  }, [file]);
  const { onChange, accept, disabled, multiple, ...inputProps } = normalizedProps;
  return <div className={cx('space-y-2', className)}>
    <label htmlFor={id} className={`flex min-h-14 cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed border-line bg-panel-soft px-4 py-3 text-sm font-semibold text-heading transition hover:border-primary hover:bg-info-soft focus-within:ring-4 focus-within:ring-focus-soft ${disabled ? 'cursor-not-allowed opacity-60' : ''}`}>
      <UploadCloud size={19} aria-hidden="true" /><span>Seleccionar archivo</span>
      <input id={id} className="sr-only" type={type} accept={accept} disabled={disabled} multiple={multiple} {...inputProps} onChange={event => { const next = event.target.files?.[0] || null; setFile(next); onChange?.(event); }} />
    </label>
    {file && <div className="flex min-w-0 items-center gap-3 rounded-lg border border-line bg-panel p-2.5">
      {preview ? <img src={preview} alt="Vista previa del archivo" className="h-14 w-14 rounded-md object-cover" /> : <span className="grid h-12 w-12 flex-none place-items-center rounded-md bg-info-soft text-info-strong"><FileText size={22} /></span>}
      <span className="min-w-0 flex-1"><span className="block truncate text-sm font-medium text-heading">{file.name}</span><span className="text-xs text-muted">{formatFileSize(file.size)}{file.type === 'application/pdf' ? ' · PDF' : file.type?.startsWith('image/') ? ' · Imagen' : ''}</span></span>
    </div>}
  </div>;
}

function formatFileSize(size = 0) { return size < 1024 * 1024 ? `${Math.max(1, Math.round(size / 1024))} KB` : `${(size / (1024 * 1024)).toFixed(1)} MB`; }

function canUseImplicitLabel(children) {
  const childArray = Children.toArray(children).filter((child) => child !== null && child !== undefined);

  return childArray.length === 1
    && isValidElement(childArray[0])
    && [Input, PasswordInput, Select, Textarea, FileInput].includes(childArray[0].type);
}
