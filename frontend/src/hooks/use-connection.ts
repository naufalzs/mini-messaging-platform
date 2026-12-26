'use client';

import { useEffect, useState } from 'react';
import { getSocket } from '@/lib/socket';

export type ConnectionState = 'live' | 'reconnecting' | 'offline';

export function useConnection(): ConnectionState {
  const [state, setState] = useState<ConnectionState>('reconnecting');

  useEffect(() => {
    const socket = getSocket();
    const onConnect = () => setState('live');
    const onDisconnect = () => setState('offline');
    const onReconnecting = () => setState('reconnecting');

    setState(socket.connected ? 'live' : 'reconnecting');
    socket.on('connect', onConnect);
    socket.on('disconnect', onDisconnect);
    socket.io.on('reconnect_attempt', onReconnecting);
    return () => {
      socket.off('connect', onConnect);
      socket.off('disconnect', onDisconnect);
      socket.io.off('reconnect_attempt', onReconnecting);
    };
  }, []);

  return state;
}
