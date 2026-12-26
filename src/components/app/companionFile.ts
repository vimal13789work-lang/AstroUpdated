import { formatDateParam } from '../../lib/appRouter';
import { exportCompanionPreferencesBundle, importCompanionPreferencesBundle } from '../../lib/numeralUtils';

/** सारी निजी पसंद (थीम, अक्षर, पिन किए पन्ने) एक फ़ाइल में */
export function savePreferencesFile(): void {
  const url = URL.createObjectURL(new Blob([exportCompanionPreferencesBundle()], { type: 'application/json;charset=utf-8' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = `astropi-settings-${formatDateParam(new Date())}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}

export function openPreferencesFile(done: (result: { count: number } | { error: 'size' | 'read' | 'format' }) => void): void {
  const input = document.createElement('input');
  input.type = 'file';
  input.accept = 'application/json';
  input.onchange = () => {
    const file = input.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) return done({ error: 'size' });
    file.text().then(
      (text) => {
        const res = importCompanionPreferencesBundle(text);
        done(res.error ? { error: 'format' } : { count: res.restoredCount });
      },
      () => done({ error: 'read' }),
    );
  };
  input.click();
}
