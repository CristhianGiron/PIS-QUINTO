/*
 * @institucion   Universidad Nacional de Loja
 * @carrera       Pedagogía de las Ciencias Experimentales - Informática
 * @asignatura    Programación Web
 * @docente       Johnny H. Sánchez L.
 * @proyecto      Sistema de Gestión de Prácticas (SGP)
 * @estudiante    Cristhian Hipólito Girón Chamba (cristhian.giron@unl.edu.ec)
 * @file          IconButton.test.jsx
 * @fecha         2026-12-07 01:24:11
 * @nota          Comprueba el comportamiento de el módulo Icon Button mediante pruebas de regresión.
 */

import { createRef } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { X } from 'lucide-react';
import { IconButton } from './IconButton';

test('icon controls expose a label and ref for keyboard focus', () => {
  const ref=createRef(); const click=jest.fn();
  render(<IconButton ref={ref} label="Cerrar panel" icon={X} onClick={click} />);
  ref.current.focus();
  expect(screen.getByRole('button',{name:'Cerrar panel'})).toHaveFocus();
  fireEvent.click(ref.current);expect(click).toHaveBeenCalledTimes(1);
});
test('busy icon controls keep their name and prevent duplicate actions', () => {
  const click=jest.fn();
  render(<IconButton aria-label="Actualizar listado" loading onClick={click} />);
  const button=screen.getByRole('button',{name:'Actualizar listado'});
  expect(button).toBeDisabled();expect(button).toHaveAttribute('aria-busy','true');
  fireEvent.click(button);expect(click).not.toHaveBeenCalled();
});
