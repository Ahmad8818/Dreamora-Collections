import { useEffect, useState } from 'react';
import { api } from '@/lib/axios';
import { Button } from '@/components/common/Button';
import { AdminShell } from '@/components/layout/AdminShell';

/**
 * Phase 1 placeholder page. Confirms the admin app boots, Tailwind/brand
 * tokens render correctly, and the axios client can reach the server's
 * /health route. Replaced by the real Dashboard in Phase 5.
 */
export function BootCheck() {
  const [status, setStatus] = useState<'idle' | 'ok' | 'error'>('idle');

  useEffect(() => {
    api
      .get('/../health')
      .then(() => setStatus('ok'))
      .catch(() => setStatus('error'));
  }, []);

  return (
    <AdminShell>
      <h1 className="text-2xl mb-2">Foundation check</h1>
      <p className="text-charcoal/70 mb-6">
        Phase 1 scaffold — admin app, Tailwind brand tokens, and API client are wired up.
        The real dashboard is built in Phase 5.
      </p>
      <div className="mb-6 text-sm">
        Server connection:{' '}
        {status === 'idle' && <span className="text-charcoal/50">checking…</span>}
        {status === 'ok' && <span className="text-green-700">connected</span>}
        {status === 'error' && (
          <span className="text-red-700">not reachable (start the server, or ignore this pre-install)</span>
        )}
      </div>
      <Button onClick={() => setStatus('idle')}>Re-check</Button>
    </AdminShell>
  );
}
