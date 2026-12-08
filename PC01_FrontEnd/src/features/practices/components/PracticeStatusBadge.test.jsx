/*
 * @institucion   Universidad Nacional de Loja
 * @carrera       Pedagogía de las Ciencias Experimentales - Informática
 * @asignatura    Programación Web
 * @docente       Johnny H. Sánchez L.
 * @proyecto      Sistema de Gestión de Prácticas (SGP)
 * @estudiante    Cristhian Hipólito Girón Chamba (cristhian.giron@unl.edu.ec)
 * @file          PracticeStatusBadge.test.jsx
 * @fecha         2026-12-07 00:04:08
 * @nota          Comprueba el comportamiento de el módulo Practice Status Badge mediante pruebas de regresión.
 */

import { render, screen } from '@testing-library/react';
import { PracticeStatusBadge } from './PracticeStatusBadge';
import { StatusBadge } from '../../../components/ui/StatusBadge';

test('practice permission is described as ongoing while approved documents keep their own status', () => {
 render(<><PracticeStatusBadge practice={{status:'APPROVED', courseActive:true}} /><StatusBadge status="APPROVED" /></>);
 expect(screen.getByText('En curso')).toBeInTheDocument();
 expect(screen.getByText('Aprobado')).toBeInTheDocument();
});
test('an inactive course and an archived practice are clearly consultative', () => {
 const view = render(<PracticeStatusBadge practice={{status:'APPROVED', courseActive:false}} />);
 expect(screen.getByText('Solo consulta')).toBeInTheDocument();
 view.rerender(<PracticeStatusBadge practice={{status:'APPROVED', archived:true}} />);
 expect(screen.getByText('Archivada')).toBeInTheDocument();
});
