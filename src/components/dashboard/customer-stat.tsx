'use client';
import { RecordSkeleton } from '@/components/loading';
import { useEffect, useState } from 'react';
import { UsersRound } from 'lucide-react';
import { requestData } from '@/lib/catalogue';
import { Button } from '../button';
import { WorkspaceTile } from './shell';

export function CustomerStat() {
  const [revision, setRevision] = useState(0);
  const [result, setResult] = useState<{ total: number } | { error: string } | null>(null);
  useEffect(() => {
    const controller = new AbortController();
    requestData<{ total: number }>('/api/admin/stats/customers', { signal: controller.signal })
      .then((data) => {
        if (!controller.signal.aborted) setResult(data);
      })
      .catch(() => {
        if (!controller.signal.aborted) setResult({ error: 'Unable to load customer count.' });
      });
    return () => controller.abort();
  }, [revision]);
  return (
    <WorkspaceTile title="Total customers">
      <div className="workspace-stat" aria-busy={result === null}>
        <span className="workspace-stat-icon">
          <UsersRound size={22} aria-hidden="true" />
        </span>
        {result === null ? (
          <RecordSkeleton label="Loading statistic" />
        ) : 'error' in result ? (
          <>
            <p role="alert">{result.error}</p>
            <Button
              variant="outline"
              onClick={() => {
                setResult(null);
                setRevision((value) => value + 1);
              }}
            >
              Retry
            </Button>
          </>
        ) : (
          <>
            <p className="workspace-stat-value">{result.total.toLocaleString('en-BD')}</p>
            <p className="muted-text">Registered customers</p>
          </>
        )}
      </div>
    </WorkspaceTile>
  );
}
