import { getStoredAuth } from '../features/auth/authStorage';

const STORAGE_PREFIX = 'sgp:form-session:v1:';
const excludedTypes = new Set(['button', 'submit', 'reset', 'image', 'file', 'hidden', 'password']);
const keysByForm = new WeakMap();
const touchedByForm = new WeakMap();
const restoredForms = new WeakSet();
const restoringForms = new WeakSet();

let installed = false;
let pendingSubmit = null;

function controlsFor(form) {
  return Array.from(form.elements).filter((control) => {
    const type = String(control.type || '').toLowerCase();
    return !excludedTypes.has(type) && !control.disabled && control.name !== 'csrf';
  });
}

function controlLabel(control) {
  const field = control.closest('[data-field-name]')?.getAttribute('data-field-name');
  const label = control.labels?.[0]?.textContent?.trim();
  return String(control.name || field || label || control.getAttribute('aria-label') || control.localName).trim();
}

function normalizeIdentity(value) {
  return String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
}

function controlIdentity(control, index) {
  return `${control.localName}:${control.type || ''}:${controlLabel(control)}:${index}`;
}

function hash(value) {
  let result = 2166136261;
  for (let index = 0; index < value.length; index += 1) {
    result ^= value.charCodeAt(index);
    result = Math.imul(result, 16777619);
  }
  return (result >>> 0).toString(36);
}

function formKey(form) {
  const cached = keysByForm.get(form);
  if (cached) return cached;

  const dialog = form.closest('[role="dialog"]');
  const title = dialog?.querySelector('h1, h2')?.textContent?.trim() || '';
  let owner = 'anonymous';
  try {
    const auth = getStoredAuth();
    owner = String(auth?.username || auth?.profile?.username || 'anonymous').toLowerCase();
  } catch {
    // Drafts remain tab-local even if authentication storage is unavailable.
  }
  const controls = controlsFor(form);
  const fields = controls.map((control, index) => ({
    identity: controlIdentity(control, index),
    value: ['code', 'codigo', 'name', 'nombre', 'email', 'correo', 'username', 'usuario', 'institution', 'institucion']
      .some((identity) => normalizeIdentity(controlLabel(control)).includes(identity))
      ? control.value || ''
      : '',
  }));
  const scope = `${owner}|${window.location.pathname}${window.location.hash}|${title}|${fields.map((field) => `${field.identity}=${field.value}`).join('|')}`;
  const key = `${STORAGE_PREFIX}${hash(scope)}`;
  keysByForm.set(form, key);
  return key;
}

function readValue(control) {
  if (control.type === 'checkbox' || control.type === 'radio') {
    return { checked: control.checked, value: control.value };
  }
  if (control.multiple) {
    return { value: Array.from(control.selectedOptions, (option) => option.value) };
  }
  return { value: control.value };
}

function saveForm(form) {
  if (restoringForms.has(form)) return;
  try {
    const key = formKey(form);
    const fields = controlsFor(form).map((control, index) => ({
      identity: controlIdentity(control, index),
      ...readValue(control),
    }));
    sessionStorage.setItem(key, JSON.stringify({ version: 1, savedAt: Date.now(), fields }));
  } catch {
    // Storage may be disabled or full; form interaction must remain usable.
  }
}

function assignNativeValue(control, value) {
  const prototype = Object.getPrototypeOf(control);
  const descriptor = Object.getOwnPropertyDescriptor(prototype, 'value');
  if (descriptor?.set) descriptor.set.call(control, value);
  else control.value = value;
}

function assignNativeChecked(control, checked) {
  const prototype = Object.getPrototypeOf(control);
  const descriptor = Object.getOwnPropertyDescriptor(prototype, 'checked');
  if (descriptor?.set) descriptor.set.call(control, checked);
  else control.checked = checked;
}

function restoreForm(form) {
  if (restoredForms.has(form)) return;
  let snapshot;
  try {
    snapshot = JSON.parse(sessionStorage.getItem(formKey(form)) || 'null');
  } catch {
    return;
  }
  if (snapshot?.version !== 1 || !Array.isArray(snapshot.fields)) return;

  const controls = controlsFor(form);
  const touched = touchedByForm.get(form) || new Set();
  let waitingForOptions = false;
  restoringForms.add(form);
  try {
    snapshot.fields.forEach((saved, index) => {
      const control = controls[index];
      if (!control || touched.has(index) || saved.identity !== controlIdentity(control, index)) return;
      if (control.type === 'checkbox' || control.type === 'radio') {
        assignNativeChecked(control, Boolean(saved.checked));
      } else if (control.multiple) {
        const values = new Set(Array.isArray(saved.value) ? saved.value : []);
        Array.from(control.options).forEach((option) => { option.selected = values.has(option.value); });
      } else {
        const value = String(saved.value ?? '');
        if (control.localName === 'select' && value && !Array.from(control.options).some((option) => option.value === value)) {
          waitingForOptions = true;
          return;
        }
        assignNativeValue(control, value);
      }
      control.dispatchEvent(new Event('input', { bubbles: true }));
      control.dispatchEvent(new Event('change', { bubbles: true }));
    });
  } finally {
    restoringForms.delete(form);
  }
  if (!waitingForOptions) restoredForms.add(form);
}

function restoreMountedForms() {
  document.querySelectorAll('form').forEach(restoreForm);
}

export function installSessionFormDrafts() {
  if (installed || typeof document === 'undefined') return;
  installed = true;

  const rememberInput = (event) => {
    const control = event.target;
    const form = control?.closest?.('form');
    if (!form || restoringForms.has(form)) return;
    const controls = controlsFor(form);
    const index = controls.indexOf(control);
    if (index >= 0) {
      const touched = touchedByForm.get(form) || new Set();
      touched.add(index);
      touchedByForm.set(form, touched);
    }
    saveForm(form);
  };

  document.addEventListener('input', rememberInput, true);
  document.addEventListener('change', rememberInput, true);
  document.addEventListener('submit', (event) => {
    const form = event.target;
    if (form instanceof HTMLFormElement) {
      saveForm(form);
      pendingSubmit = { key: formKey(form), at: Date.now() };
    }
  }, true);
  document.addEventListener('click', (event) => {
    const button = event.target?.closest?.('button, input[type="submit"], input[type="image"]');
    const form = button?.closest('form');
    const label = normalizeIdentity(button?.getAttribute('aria-label') || button?.textContent);
    if (form && /^(guardar|crear|actualizar|registrar|enviar|subir|save|create|update|submit)\b/.test(label.trim())) {
      saveForm(form);
      pendingSubmit = { key: formKey(form), at: Date.now() };
    }
  }, true);

  restoreMountedForms();
  const observer = new MutationObserver(restoreMountedForms);
  observer.observe(document.body, { childList: true, subtree: true });
}

export function captureActiveFormDraftKey() {
  if (pendingSubmit && Date.now() - pendingSubmit.at < 120000) {
    const key = pendingSubmit.key;
    pendingSubmit = null;
    return key;
  }
  pendingSubmit = null;
  return null;
}

export function markActiveFormDraftSaved(key) {
  if (!key) return;
  try {
    sessionStorage.removeItem(key);
  } catch {
    // A saved record must not fail because session storage is unavailable.
  }
  if (pendingSubmit?.key === key) pendingSubmit = null;
}
