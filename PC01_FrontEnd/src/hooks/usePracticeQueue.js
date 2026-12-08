/*
 * @institucion   Universidad Nacional de Loja
 * @carrera       Pedagogía de las Ciencias Experimentales - Informática
 * @asignatura    Programación Web
 * @docente       Johnny H. Sánchez L.
 * @proyecto      Sistema de Gestión de Prácticas (SGP)
 * @estudiante    Cristhian Hipólito Girón Chamba (cristhian.giron@unl.edu.ec)
 * @file          usePracticeQueue.js
 * @fecha         2026-12-07 11:08:36
 * @nota          Gestiona el estado y la integración de usePracticeQueue en la interfaz React.
 */

import { useEffect, useState } from 'react';
import { apiRequest } from '../api/client';
import { fetchAllPages } from '../utils/pagination';
import { documentSources, nextPracticeStep, practiceRows } from '../utils/practiceExperience';

// One request per document source, never one request per student or list row.
export function usePracticeQueue({ token, roles, enabled, revision }) {
  const roleKey = [...roles].sort().join(',');
  const [state, setState] = useState(null);
  useEffect(() => {
    let active = true;
    if (!enabled || !token) { setState(null); return undefined; }
    const sources = documentSources(roleKey.split(','));
    setState({ token, roleKey, loading: true, documents: [], failed: [] });
    Promise.allSettled(sources.map(source => fetchAllPages(apiRequest, source.path, { token }))).then(results => {
      if (!active) return;
      const failed = [];
      const documents = sources.map((source, index) => {
        if (results[index].status === 'rejected') failed.push(source.key);
        return { ...source, rows: results[index].status === 'fulfilled' ? results[index].value : [] };
      });
      setState({ token, roleKey, loading: false, documents, failed });
    });
    return () => { active = false; };
  }, [token, roleKey, enabled, revision]);
  return state?.token === token && state.roleKey === roleKey ? state
    : { loading: enabled, documents: [], failed: [] };
}

export function practiceQueueStep(practice, roles, summary) {
  const operational = practice.status === 'APPROVED' && !practice.archived && practice.courseActive !== false;
  if (operational && summary.loading) return { title: 'Cargando…' };
  const documents = summary.documents.map(source => ({ ...source, rows: practiceRows(source.rows, practice.id) }));
  const next = nextPracticeStep(practice, roles, documents, summary.failed);
  return next;
}
