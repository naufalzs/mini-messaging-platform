'use client';

import { useLocalStorage } from './use-local-storage';

export function useSavedSender(): [string, (sender: string) => void] {
  const [sender, setSender] = useLocalStorage('messaging.sender');
  return [sender ?? '', setSender];
}
