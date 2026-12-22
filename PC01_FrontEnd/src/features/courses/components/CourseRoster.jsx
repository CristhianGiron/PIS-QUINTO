/*
 * @institucion   Universidad Nacional de Loja
 * @carrera       Pedagogía de las Ciencias Experimentales - Informática
 * @asignatura    Programación Web
 * @docente       Johnny H. Sánchez L.
 * @proyecto      Sistema de Gestión de Prácticas (SGP)
 * @estudiante    Cristhian Hipólito Girón Chamba (cristhian.giron@unl.edu.ec)
 * @file          CourseRoster.jsx
 * @fecha         2026-11-09 11:08:16
 * @nota          Permite al personal autorizado gestionar la pertenencia académica de estudiantes al paralelo.
 */

import { useCallback, useEffect, useState } from 'react';
import { apiRequest } from '../../../api/client';
import { useAuth } from '../../auth/context/AuthContext';
import { useConfirm } from '../../../components/ui/ConfirmDialog';
import { EntitySelect } from '../../../components/ui/EntitySelect';
import { Field } from '../../../components/ui/FormControls';
import { SectionCard } from '../../../components/ui/SectionCard';
import { Alert } from '../../../components/ui/Alert';
import { PrimaryButton, SecondaryButton } from '../../../components/ui/ActionBar';
import { DataTable } from '../../../components/ui/DataTable';
import { StudentDetails } from '../../accounts/components/StudentDetails';
import { Modal } from '../../../components/ui/Modal';
import { PersonCell } from '../../../components/PersonCell';
import { ActionMenu } from '../../../components/ui/ActionMenu';
import { RotateCcw, UserMinus } from 'lucide-react';

export function CourseRoster({ courseId, courseName, compact = false, readOnly = false }) {
  const { token } = useAuth();
  const confirm = useConfirm();
  const [rows, setRows] = useState([]);
  const [studentId, setStudentId] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [revision, setRevision] = useState(0);
  const [adding, setAdding] = useState(false);
  const base = `/api/courses/${courseId}`;
  useEffect(() => {
    let active = true;
    setLoading(true); setError(''); setRows([]);setStudentId('');setMessage('');
    apiRequest(`${base}/students`, { token }).then(payload => {
      if (active) setRows(Array.isArray(payload) ? payload : []);
    }).catch(e => { if (active) setError(e.message); }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [base, token, revision]);
  const label = useCallback(row => [row.names, row.lastNames].filter(Boolean).join(' ') || row.institutionalEmail || 'Estudiante', []);
  async function change(id, remove = false) {
    if (remove && !await confirm({ title: 'Retirar pertenencia al paralelo', description: 'El personal académico dejará de poder asignarle nuevas prácticas de este paralelo. Sus prácticas existentes y su historial se conservarán.', details: courseName, confirmLabel: 'Retirar pertenencia', tone: 'warning' })) return;
    setLoading(true);setError('');setMessage('');
    try {
      await apiRequest(`${base}/students/${id}`, { token, method: remove ? 'DELETE' : 'PUT' });
      const payload = await apiRequest(`${base}/students`, { token });setRows(Array.isArray(payload) ? payload : []);setStudentId('');
      setMessage(remove ? 'Pertenencia retirada' : 'Estudiante asignado al paralelo');
      setAdding(false);
    } catch(e) { setError(e.message); } finally { setLoading(false); }
  }
  return <SectionCard title={compact ? 'Pertenencia al paralelo' : 'Estudiantes del paralelo'} collapsible={compact} defaultCollapsed={compact} action={!readOnly && <PrimaryButton disabled={loading} onClick={() => { setError(''); setAdding(true); }}>Añadir estudiante</PrimaryButton>}>
    {error && <Alert tone="error">{error}</Alert>}{message && <Alert tone="success">{message}</Alert>}
    {readOnly && <Alert tone="info">Este paralelo pertenece a un periodo anterior. Sus estudiantes se conservan aquí como historial; las nuevas asignaciones se hacen en el periodo vigente.</Alert>}
    <Modal open={adding} onClose={() => { if (!loading) { setAdding(false); setError(''); } }} title="Añadir estudiante al paralelo" description="Cada estudiante mantiene una sola pertenencia vigente por periodo lectivo. El ciclo curricular puede avanzar." maxWidth="max-w-xl">
      {error && <Alert tone="error">{error}</Alert>}
      <form className="space-y-4" onSubmit={event => { event.preventDefault(); change(studentId); }}>
        <Field label="Estudiante de la carrera"><EntitySelect path={`${base}/student-candidates`} value={studentId} onChange={setStudentId} getOptionLabel={label} placeholder="Seleccionar estudiante" /></Field>
        <PrimaryButton type="submit" disabled={loading || !studentId}>Asignar al paralelo</PrimaryButton>
      </form>
    </Modal>
    <SecondaryButton type="button" disabled={loading} onClick={() => setRevision(value => value + 1)}>Actualizar pertenencias</SecondaryButton>
    <DataTable loading={loading} rows={rows} emptyText="Todavía no se han asignado estudiantes a este paralelo." columns={[
      { key: 'studentIdentity', header: 'Estudiante', render: row => <PersonCell person={row} fallback={label(row)} /> },
      { key: 'active', header: 'Pertenencia', render: row => row.active ? 'Vigente' : 'Histórica / retirada' },
      ...(!readOnly ? [{ key: 'actions', header: 'Acciones', render: row => <ActionMenu label={`Opciones de ${row.names || row.studentFullName || 'estudiante'}`} actions={[{ key: row.active ? 'remove-membership' : 'restore-membership', label: row.active ? 'Retirar pertenencia' : 'Restaurar pertenencia', icon: row.active ? UserMinus : RotateCcw, disabled: loading, onClick: () => change(row.id, row.active) }]} /> }] : []),
    ]} detailsTitle="Ficha del estudiante" detailsDescription="Información de contacto y pertenencia académica." renderDetails={row => <StudentDetails student={{ ...row, courseName: row.courseName || courseName }} />} />
  </SectionCard>;
}
