'use client';
import { FailureState } from '@/components/failure-state';
import { RecordSkeleton } from '@/components/loading';
import { useEffect, useState } from 'react';
import { UsersRound } from 'lucide-react';
import { requestData } from '@/lib/catalogue';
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
      .catch((cause: unknown) => {
        if (!controller.signal.aborted)
          setResult({
            error: cause instanceof Error ? cause.message : 'Unable to load customer count.',
          });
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
          <FailureState
            error={result.error}
            title="Unable to load customer count."
            retry={() => {
              setResult(null);
              setRevision((value) => value + 1);
            }}
          />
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
