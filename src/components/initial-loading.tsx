'use client';
import { useSyncExternalStore } from 'react';
import { BrandLoading } from './loading';
const subscribe = () => () => {};
const clientSnapshot = () => false;
const serverSnapshot = () => true;
export function InitialLoading() {
  const initial = useSyncExternalStore(subscribe, clientSnapshot, serverSnapshot);
  return initial ? <BrandLoading /> : null;
}
