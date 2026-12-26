'use client';

import { isValidPhone } from '@messaging/shared';
import { useCallback, useMemo } from 'react';
import { useLocalStorage } from './use-local-storage';

const KEY = 'messaging.recentReceivers';
const LIMIT = 20;

export interface RecentReceiver {
  receiver: string;
  lastUsedAt: string;
  preview: string | null;
}

function parse(raw: string | null): RecentReceiver[] {
  if (!raw) return [];
  try {
    const value: unknown = JSON.parse(raw);
    if (!Array.isArray(value)) return [];
    return value.filter(
      (item): item is RecentReceiver =>
        typeof item === 'object' &&
        item !== null &&
        isValidPhone((item as RecentReceiver).receiver) &&
        typeof (item as RecentReceiver).lastUsedAt === 'string',
    );
  } catch {
    return [];
  }
}

export function useRecentReceivers() {
  const [raw, setRaw] = useLocalStorage(KEY);
  const receivers = useMemo(() => parse(raw), [raw]);

  const remember = useCallback(
    (receiver: string, preview?: string) => {
      const current = parse(window.localStorage.getItem(KEY));
      const existing = current.find((item) => item.receiver === receiver);
      const next: RecentReceiver = {
        receiver,
        lastUsedAt: new Date().toISOString(),
        preview: preview ?? existing?.preview ?? null,
      };
      const updated = existing
        ? current.map((item) => (item.receiver === receiver ? next : item))
        : [next, ...current];
      setRaw(JSON.stringify(updated.slice(0, LIMIT)));
    },
    [setRaw],
  );

  return { receivers, remember };
}
