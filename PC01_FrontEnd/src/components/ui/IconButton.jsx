/*
 * @institucion   Universidad Nacional de Loja
 * @carrera       Pedagogía de las Ciencias Experimentales - Informática
 * @asignatura    Programación Web
 * @docente       Johnny H. Sánchez L.
 * @proyecto      Sistema de Gestión de Prácticas (SGP)
 * @estudiante    Cristhian Hipólito Girón Chamba (cristhian.giron@unl.edu.ec)
 * @file          IconButton.jsx
 * @fecha         2026-12-07 01:24:11
 * @nota          Implementa el componente IconButton de la interfaz del SGP.
 */

import { forwardRef } from 'react';
import { Loader2 } from 'lucide-react';

export const IconButton = forwardRef(function IconButton({
  children, icon: Icon, label, className = '', loading = false, disabled = false,
  type = 'button', ...props
}, ref) {
  return <button {...props} ref={ref} type={type}
    aria-label={label || props['aria-label']} title={props.title || label || props['aria-label']} aria-busy={loading || undefined}
    disabled={disabled || loading} className={`sgp-icon-button ${className}`}>
    {loading ? <Loader2 size={18} aria-hidden="true" className="animate-spin" />
      : Icon ? <Icon size={18} aria-hidden="true" /> : children}
  </button>;
});
