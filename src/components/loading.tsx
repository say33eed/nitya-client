import type { CSSProperties } from 'react';
import Image from 'next/image';
import studio from './shop/product-studio.module.css';
import market from './shop/market.module.css';
import cart from './dashboard/cart-view.module.css';

export function Skeleton({
  width = '100%',
  height = 14,
  className = '',
  style,
}: {
  width?: string | number;
  height?: string | number;
  className?: string;
  style?: CSSProperties;
}) {
  return (
    <span
      aria-hidden="true"
      className={`nitya-skeleton ${className}`}
      style={{ width, height, ...style }}
    />
  );
}
export function CardSkeleton({
  card = '',
  media = '',
  kind = 'product',
}: {
  card?: string;
  media?: string;
  kind?: 'product' | 'offer' | 'category';
}) {
  return (
    <div className={`${card} nitya-loading-card`} aria-hidden="true">
      {kind === 'offer' && <Skeleton width="32%" />}
      <div className={`${media} nitya-skeleton`} />
      {kind === 'product' && <Skeleton width="65%" height={11} />}
      <Skeleton width="85%" height={18} />
      <Skeleton width="48%" height={kind === 'category' ? 11 : 22} />
      {kind !== 'category' && <Skeleton height={44} style={{ borderRadius: 999 }} />}
    </div>
  );
}
export function RecordSkeleton({
  count = 4,
  label = 'Loading records',
}: {
  count?: number;
  label?: string;
}) {
  return (
    <div className="nitya-loading-records" role="status" aria-label={label} aria-busy="true">
      {Array.from({ length: count }, (_, i) => (
        <div className="nitya-loading-record" key={i}>
          <Skeleton width={48} height={48} />
          <div className="nitya-loading-stack">
            <Skeleton width="76%" />
            <Skeleton width="48%" height={10} />
          </div>
          <Skeleton width="80%" />
          <Skeleton width="85%" height={30} style={{ borderRadius: 999 }} />
        </div>
      ))}
    </div>
  );
}
export function ChartSkeleton() {
  return (
    <div className="nitya-loading-stack" role="status" aria-label="Loading chart" aria-busy="true">
      {Array.from({ length: 3 }, (_, i) => (
        <div className="nitya-loading-stack" key={i}>
          <Skeleton width="32%" height={12} />
          <Skeleton height={10} />
        </div>
      ))}
    </div>
  );
}
export function FormSkeleton() {
  return (
    <div className="nitya-loading-stack" role="status" aria-label="Loading form" aria-busy="true">
      <Skeleton width="35%" height={22} />
      <Skeleton height={120} />
      {Array.from({ length: 4 }, (_, i) => (
        <div className="nitya-loading-stack" key={i}>
          <Skeleton width="28%" height={12} />
          <Skeleton height={48} />
        </div>
      ))}
      <Skeleton height={48} width="45%" style={{ borderRadius: 999 }} />
    </div>
  );
}
export function CartSkeleton({ checkout = false }: { checkout?: boolean }) {
  return (
    <div
      className={cart.layout}
      role="status"
      aria-label={checkout ? 'Loading checkout' : 'Loading cart'}
      aria-busy="true"
    >
      <div className="nitya-loading-stack">
        {checkout ? (
          <div className="surface nitya-loading-panel">
            <FormSkeleton />
          </div>
        ) : (
          <RecordSkeleton count={3} label="Loading cart items" />
        )}
      </div>
      <div className="surface nitya-loading-panel nitya-loading-stack">
        <Skeleton width="65%" height={24} />
        <Skeleton />
        <Skeleton />
        <Skeleton width="48%" height={28} />
        <Skeleton height={48} style={{ borderRadius: 999 }} />
      </div>
    </div>
  );
}
export function WorkspaceSkeleton({ view = 'overview' }: { view?: string }) {
  return (
    <main className="workspace" role="status" aria-label="Loading workspace" aria-busy="true">
      <div className="workspace-content">
        <Skeleton width="min(65%, 320px)" height={34} />
        {view === 'cart' || view === 'checkout' ? (
          <CartSkeleton checkout={view === 'checkout'} />
        ) : view === 'add-products' ? (
          <div className="workspace-tile">
            <FormSkeleton />
          </div>
        ) : view === 'profile' ? (
          <div className="surface profile-card nitya-loading-stack">
            <Skeleton width={72} height={72} />
            <Skeleton width="45%" height={24} />
            <Skeleton width="65%" />
            <Skeleton width={140} height={44} />
          </div>
        ) : view !== 'overview' ? (
          <RecordSkeleton />
        ) : (
          <>
            <div className="admin-metrics">
              {Array.from({ length: 4 }, (_, i) => (
                <div className="workspace-tile nitya-loading-stack" key={i}>
                  <Skeleton width="65%" />
                  <Skeleton width={36} height={36} />
                  <Skeleton width="45%" height={36} />
                </div>
              ))}
            </div>
            <div className="workspace-tile">
              <ChartSkeleton />
            </div>
          </>
        )}
      </div>
      <div className="workspace-dock nitya-loading-dock" aria-hidden="true">
        {Array.from({ length: 4 }, (_, i) => (
          <Skeleton key={i} width={44} height={48} />
        ))}
      </div>
    </main>
  );
}
export function ProductSkeleton() {
  return (
    <main className={studio.studio} role="status" aria-label="Loading product" aria-busy="true">
      <div className={studio.crumb}>
        <Skeleton width="28%" />
        <Skeleton width="35%" />
      </div>
      <div className={studio.layout}>
        <div className={`${studio.photo} nitya-skeleton`} />
        <div className={studio.info}>
          <Skeleton width="80%" height={44} />
          <Skeleton width="45%" height={18} />
          <Skeleton width="35%" height={36} />
          <div className={studio.tiles}>
            {Array.from({ length: 3 }, (_, i) => (
              <div className={studio.tile} key={i}>
                <Skeleton width={24} height={24} />
                <Skeleton />
                <Skeleton width="60%" />
              </div>
            ))}
          </div>
          <div className="surface nitya-loading-panel">
            <ChartSkeleton />
          </div>
          <Skeleton height={52} style={{ borderRadius: 999 }} />
        </div>
      </div>
    </main>
  );
}
export function MarketSkeleton() {
  return (
    <main
      className="nitya-loading-page nitya-loading-stack"
      role="status"
      aria-label="Loading market"
      aria-busy="true"
    >
      <Skeleton width="45%" height={40} />
      <Skeleton height={48} />
      <div className={market.grid}>
        {Array.from({ length: 12 }, (_, i) => (
          <CardSkeleton key={i} card={market.card} media={market.media} />
        ))}
      </div>
    </main>
  );
}
export function BrandLoading() {
  return (
    <div className="nitya-brand-loading" role="status" aria-label="Loading nitya" aria-busy="true">
      <Image src="/brand/icon.svg" width={64} height={64} alt="" priority />
      <span className="nitya-loading-wordmark">nitya</span>
      <p>Everyday needs, simplified.</p>
      <span className="nitya-loading-progress" aria-hidden="true" />
    </div>
  );
}

export function AuthSkeleton({ mode }: { mode: 'login' | 'register' | 'forgot' | 'reset' }) {
  const register = mode === 'register';
  const social = register || mode === 'login';
  const fields = register ? 4 : mode === 'forgot' ? 1 : 2;
  return (
    <main
      className="auth-layout"
      role="status"
      aria-label="Loading authentication"
      aria-busy="true"
    >
      <section className="auth-content">
        <Skeleton width="30%" height={12} />
        <Skeleton width="90%" height={52} style={{ marginTop: 12 }} />
        <div className="auth-intro">
          <Skeleton width="85%" />
        </div>
        {register && (
          <div className="auth-label">
            <Skeleton width="30%" />
            <Skeleton height={48} />
          </div>
        )}
        {social && (
          <>
            <Skeleton height={44} style={{ borderRadius: 999, marginTop: 12 }} />
            <div className="auth-divider">
              <Skeleton width={120} height={12} />
            </div>
          </>
        )}
        <div className="auth-form">
          {Array.from({ length: fields }, (_, i) => (
            <div className="auth-label" key={i}>
              <Skeleton width="30%" height={12} />
              <Skeleton height={48} />
            </div>
          ))}
          {mode === 'login' && <Skeleton width="35%" />}
          {(register || mode === 'reset') && (
            <div className="nitya-loading-stack">
              <Skeleton width="55%" />
              <Skeleton width="48%" />
              <Skeleton width="50%" />
            </div>
          )}
          <Skeleton height={52} style={{ borderRadius: 999 }} />
        </div>
        <div className="auth-footer">
          <Skeleton width="65%" style={{ marginInline: 'auto' }} />
        </div>
      </section>
      <aside className="auth-art nitya-skeleton" />
    </main>
  );
}
