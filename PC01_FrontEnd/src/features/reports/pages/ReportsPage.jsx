/*
 * @institucion   Universidad Nacional de Loja
 * @carrera       Pedagogía de las Ciencias Experimentales - Informática
 * @asignatura    Programación Web
 * @docente       Johnny H. Sánchez L.
 * @proyecto      Sistema de Gestión de Prácticas (SGP)
 * @estudiante    Cristhian Hipólito Girón Chamba (cristhian.giron@unl.edu.ec)
 * @file          ReportsPage.jsx
 * @fecha         2026-11-09 11:08:16
 * @nota          Presenta los reportes y filtros de consulta autorizados.
 */

import { IconTile } from '../../../components/ui/IconTile';
import { useEffect, useState } from 'react';
import { BarChart3 } from 'lucide-react';
import { apiRequest } from '../../../api/client';
import { useAuth } from '../../auth/context/AuthContext';
import { Alert } from '../../../components/ui/Alert';
import { DataTable } from '../../../components/ui/DataTable';
import { ModuleTabs, ModuleTab } from '../../../components/ui/ModuleTabs';
import { PageHeader } from '../../../components/ui/PageHeader';
import { SectionCard } from '../../../components/ui/SectionCard';
import { Skeleton } from '../../../components/ui/Skeleton';
import { setHashRoute } from '../../../utils/routes';

const visualVariants = ['a', 'b', 'c', 'd', 'e'];

export function ReportsPage() {
  const { token } = useAuth();
  const [view, setView] = useState('summary');
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;

    async function loadReport() {
      setLoading(true);
      setError('');

      try {
        const data = await apiRequest('/api/reports/coordination', { token });

        if (active) {
          setReport(data);
        }
      } catch (requestError) {
        if (active) {
          setError(requestError.message);
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadReport();

    return () => {
      active = false;
    };
  }, [token]);

  return (
    <>
      <PageHeader
        eyebrow="Coordinacion"
        title="Seguimiento general"
        description="Consulta pendientes, correcciones, aprobaciones y tiempos de revisión del proceso de prácticas."
      />

      <ModuleTabs aria-label="Vistas de seguimiento">
        {[['summary', 'Resumen'], ['documents', 'Documentos'], ['courses', 'Paralelos'], ['times', 'Tiempos de revisión']].map(([id, label]) => <ModuleTab key={id} active={view === id} onClick={() => setView(id)}>{label}</ModuleTab>)}
      </ModuleTabs>
      {error && <Alert tone="error">{error}</Alert>}

      {loading ? (
        <SectionCard>
          <Skeleton lines={6} />
        </SectionCard>
      ) : report ? (
        <>
          {view === 'summary' && <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
            {(report?.summary || []).map((metric, index) => (
              <section
                className={`sgp-visual-card sgp-visual-card-${visualVariants[index % visualVariants.length]} rounded-lg border p-4 shadow-card`}
                key={metric.key}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="relative">
                    <p className="text-xs font-medium uppercase tracking-normal">{metric.label}</p>
                    <p className="mt-3 text-3xl font-medium leading-none text-heading dark:text-heading">{metric.value}</p>
                  </div>
                  <IconTile icon={BarChart3} />
                </div>
              </section>
            ))}
          </div>}

          {view === 'documents' && <SectionCard
            description="Cantidad de documentos en borrador, revisión, corrección y aprobación."
            title="Estado de documentos"
          >
            <DataTable
              columns={DOCUMENT_STATUS_COLUMNS}
              emptyText="Aun no hay documentos para mostrar."
              rows={report?.documentsByType || []}
            />
          </SectionCard>}

          {view === 'courses' && <SectionCard
            description="Pendientes, correcciones y aprobaciones organizadas por paralelo."
            title="Revisión por paralelo"
          >
            <DataTable
              columns={COURSE_COLUMNS}
              keyField="courseId"
              emptyText="Aun no hay paralelos con documentos revisables."
              rows={report?.approvalsByCourse || []}
              onRowClick={row => setHashRoute(`courses?courseId=${row.courseId}`)}
            />
          </SectionCard>}

          {view === 'times' && <SectionCard
            description="Tiempo promedio desde el envío del documento hasta su aprobación."
            title="Tiempo de revisión"
          >
            <DataTable
              columns={REVIEW_TIME_COLUMNS}
              emptyText="Aun no hay revisiones completadas."
              rows={report?.reviewTimes || []}
            />
          </SectionCard>}
        </>
      ) : <SectionCard title="Reporte no disponible"><p className="text-sm text-body">No se pudieron consultar los indicadores. Recarga la página para reintentar.</p></SectionCard>}
    </>
  );
}

const DOCUMENT_STATUS_COLUMNS = [
  { key: 'documentType', header: 'Documento' },
  { key: 'draft', header: 'Borrador' },
  { key: 'submitted', header: 'Pendiente' },
  { key: 'needsCorrection', header: 'Correcciones' },
  { key: 'approved', header: 'Aprobado' },
  { key: 'total', header: 'Total' },
];

const COURSE_COLUMNS = [
  { key: 'courseName', header: 'Paralelo' },
  { key: 'pending', header: 'Pendientes' },
  { key: 'needsCorrection', header: 'Correcciones' },
  { key: 'approved', header: 'Aprobados' },
  {
    key: 'averageReviewHours',
    header: 'Horas promedio',
    render: (row) => formatHours(row.averageReviewHours),
  },
];

const REVIEW_TIME_COLUMNS = [
  { key: 'documentType', header: 'Documento' },
  { key: 'reviewedDocuments', header: 'Revisados' },
  {
    key: 'averageReviewHours',
    header: 'Horas promedio',
    render: (row) => formatHours(row.averageReviewHours),
  },
];

function formatHours(value) {
  return value || value === 0 ? `${value} h` : '-';
}
