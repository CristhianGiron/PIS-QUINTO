import { useCallback, useEffect, useState } from 'react';
import { ImageOff, Save } from 'lucide-react';
import { apiRequest } from '../../../api/client';
import { useAuth } from '../../auth/context/AuthContext';
import { Alert } from '../../../components/ui/Alert';
import { EntityImagePicker } from '../../../components/ui/EntityImage';
import { PrimaryButton, SecondaryButton } from '../../../components/ui/ActionBar';
import { Field, Input } from '../../../components/ui/FormControls';
import { PageHeader } from '../../../components/ui/PageHeader';
import { SectionCard } from '../../../components/ui/SectionCard';
import { useConfirm } from '../../../components/ui/ConfirmDialog';

const EMPTY_PROFILE = { address: '', phone: '', email: '', website: '' };

export function MyInstitutionProfilePage() {
  const { token } = useAuth();
  const confirm = useConfirm();
  const [institution, setInstitution] = useState(null);
  const [form, setForm] = useState(EMPTY_PROFILE);
  const [logoFile, setLogoFile] = useState(null);
  const [logoPickerVersion, setLogoPickerVersion] = useState(0);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [logoBusy, setLogoBusy] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const loadInstitution = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const result = await apiRequest('/api/institutions/me', { token });
      setInstitution(result);
      setForm({
        address: result.address || '',
        phone: result.phone || '',
        email: result.email || '',
        website: result.website || '',
      });
    } catch (requestError) {
      setError(requestError.message || 'No se pudo cargar la institución asignada a tu cuenta.');
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => { loadInstitution(); }, [loadInstitution]);

  function updateField(name, value) {
    setForm(current => ({ ...current, [name]: value }));
    setMessage('');
  }

  async function saveProfile(event) {
    event.preventDefault();
    setSaving(true);
    setError('');
    setMessage('');
    try {
      const result = await apiRequest('/api/institutions/me', { method: 'PATCH', token, body: form });
      setInstitution(current => ({ ...current, ...result }));
      setMessage('Datos de contacto guardados.');
    } catch (requestError) {
      setError(requestError.message || 'No se pudieron guardar los datos de contacto.');
    } finally {
      setSaving(false);
    }
  }

  async function saveLogo() {
    if (!logoFile) return;
    setLogoBusy(true);
    setError('');
    setMessage('');
    try {
      const body = new FormData();
      body.append('image', logoFile);
      const result = await apiRequest('/api/institutions/me/logo', { method: 'PUT', token, body });
      setInstitution(current => ({ ...current, ...result }));
      setLogoFile(null);
      setLogoPickerVersion(value => value + 1);
      setMessage('Logotipo guardado.');
    } catch (requestError) {
      setError(requestError.message || 'No se pudo guardar el logotipo.');
    } finally {
      setLogoBusy(false);
    }
  }

  async function removeLogo() {
    if (!await confirm({ title: 'Quitar logotipo institucional', description: 'El logotipo dejará de mostrarse en las pantallas y documentos que usan la identidad de esta institución.', details: institution?.name || '', confirmLabel: 'Quitar logotipo', tone: 'danger' })) return;
    setLogoBusy(true);
    setError('');
    setMessage('');
    try {
      await apiRequest('/api/institutions/me/logo', { method: 'DELETE', token });
      setInstitution(current => ({ ...current, logoImageUrl: null }));
      setLogoFile(null);
      setLogoPickerVersion(value => value + 1);
      setMessage('Logotipo quitado.');
    } catch (requestError) {
      setError(requestError.message || 'No se pudo quitar el logotipo.');
    } finally {
      setLogoBusy(false);
    }
  }

  const logoPath = institution?.logoImageUrl || '';

  return <>
    <PageHeader eyebrow="Institución" title="Datos de mi institución"
      description="Actualiza los datos de contacto y el logotipo de la institución vinculada a tu cuenta." />
    {error && <Alert tone="error">{error}</Alert>}
    {message && <Alert tone="success">{message}</Alert>}
    {loading ? <p role="status">Cargando los datos de tu institución…</p> : !institution ? (
      <SectionCard title="Institución no disponible">
        <p className="text-sm text-body">No se encontró una institución asociada a tu cuenta. Solicita a administración que revise la asignación.</p>
        <SecondaryButton className="mt-4" onClick={loadInstitution}>Reintentar</SecondaryButton>
      </SectionCard>
    ) : <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(18rem,0.7fr)]">
      <SectionCard title={institution.name}>
        <dl className="grid gap-3 border-b border-line pb-4 text-sm sm:grid-cols-2">
          <div><dt className="text-muted">Código</dt><dd className="mt-1 font-medium text-heading">{institution.code || 'No registrado'}</dd></div>
          <div><dt className="text-muted">Tipo</dt><dd className="mt-1 font-medium text-heading">{institution.type || 'No registrado'}</dd></div>
          <div><dt className="text-muted">Sostenimiento</dt><dd className="mt-1 font-medium text-heading">{institution.support || 'No registrado'}</dd></div>
          <div><dt className="text-muted">Ubicación</dt><dd className="mt-1 font-medium text-heading">{[institution.parish, institution.canton, institution.province].filter(Boolean).join(', ') || 'No registrada'}</dd></div>
        </dl>
        <form className="mt-4 space-y-4" onSubmit={saveProfile}>
          <Field label="Dirección"><Input maxLength={255} value={form.address} onChange={event => updateField('address', event.target.value)} /></Field>
          <div className="grid gap-4 md:grid-cols-2">
            <Field label="Teléfono"><Input maxLength={20} value={form.phone} onChange={event => updateField('phone', event.target.value)} /></Field>
            <Field label="Correo institucional"><Input maxLength={120} type="email" value={form.email} onChange={event => updateField('email', event.target.value)} /></Field>
          </div>
          <Field label="Sitio web"><Input maxLength={180} type="url" value={form.website} onChange={event => updateField('website', event.target.value)} /></Field>
          <PrimaryButton disabled={loading || logoBusy} icon={Save} loading={saving} type="submit">Guardar datos de contacto</PrimaryButton>
        </form>
      </SectionCard>
      <SectionCard title="Logotipo institucional">
        <EntityImagePicker key={logoPickerVersion} label="Logotipo" file={logoFile} onChange={setLogoFile} currentPath={logoPath} logo />
        <div className="mt-4 flex flex-wrap gap-3">
          <PrimaryButton disabled={!logoFile || saving} loading={logoBusy} onClick={saveLogo}>Guardar logotipo</PrimaryButton>
          {institution.logoImageUrl && <SecondaryButton disabled={logoBusy || saving} icon={ImageOff} onClick={removeLogo}>Quitar logotipo</SecondaryButton>}
        </div>
      </SectionCard>
    </div>}
  </>;
}
