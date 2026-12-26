'use client';

import {
  WS_EVENTS,
  type MessageDto,
  type MessageStatusEvent,
  type SubscribeAck,
} from '@messaging/shared';
import { useCallback, useEffect, useReducer, useRef, useState } from 'react';
import { errorMessages, listMessages } from '@/lib/api-client';
import { initialMessagesState, messagesReducer } from '@/lib/messages-state';
import { getSocket } from '@/lib/socket';

export interface UseMessagesResult {
  messages: MessageDto[];
  loading: boolean;
  error: string[] | null;
  lastUpdatedAt: number | null;
  reload: () => void;
  upsert: (message: MessageDto) => void;
}

export function useMessages(receiver: string | null): UseMessagesResult {
  const [state, dispatch] = useReducer(messagesReducer, initialMessagesState);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string[] | null>(null);
  const [lastUpdatedAt, setLastUpdatedAt] = useState<number | null>(null);
  const pending = useRef<AbortController | null>(null);
  const knownIds = useRef(new Set<string>());

  useEffect(() => {
    knownIds.current = new Set(state.messages.map((message) => message.id));
  }, [state.messages]);

  const load = useCallback(async () => {
    if (!receiver) return;
    pending.current?.abort();
    const controller = new AbortController();
    pending.current = controller;
    setLoading(true);
    try {
      const messages = await listMessages(receiver, controller.signal);
      dispatch({ type: 'loaded', messages });
      setError(null);
      setLastUpdatedAt(Date.now());
    } catch (cause) {
      if (!controller.signal.aborted) setError(errorMessages(cause));
    } finally {
      if (pending.current === controller) {
        pending.current = null;
        setLoading(false);
      }
    }
  }, [receiver]);

  useEffect(() => {
    dispatch({ type: 'reset' });
    setError(null);
    void load();
    return () => pending.current?.abort();
  }, [load]);

  useEffect(() => {
    if (!receiver) return;
    const socket = getSocket();

    const subscribe = () => {
      socket.emit(WS_EVENTS.subscribe, { receiver }, (ack: SubscribeAck) => {
        if (!ack.ok) setError([ack.error ?? 'Live updates are unavailable']);
      });
    };
    const onReconnect = () => {
      subscribe();
      void load();
    };
    const onStatus = (event: MessageStatusEvent) => {
      if (event.receiver !== receiver) return;
      if (knownIds.current.has(event.messageId)) {
        dispatch({ type: 'statusChanged', event });
        setLastUpdatedAt(Date.now());
      } else if (!pending.current) {
        void load();
      }
    };

    if (socket.connected) subscribe();
    socket.on('connect', subscribe);
    socket.io.on('reconnect', onReconnect);
    socket.on(WS_EVENTS.status, onStatus);
    return () => {
      socket.emit(WS_EVENTS.unsubscribe, { receiver });
      socket.off('connect', subscribe);
      socket.io.off('reconnect', onReconnect);
      socket.off(WS_EVENTS.status, onStatus);
    };
  }, [receiver, load]);

  const upsert = useCallback((message: MessageDto) => {
    knownIds.current.add(message.id);
    dispatch({ type: 'upserted', message });
  }, []);
  const reload = useCallback(() => void load(), [load]);

  return { messages: state.messages, loading, error, lastUpdatedAt, reload, upsert };
}
