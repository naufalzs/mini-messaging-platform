'use client';

import { PHONE_PATTERN, type MessageDto } from '@messaging/shared';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useCallback, useMemo, useState } from 'react';
import { toast } from 'sonner';
import { useConnection } from '@/hooks/use-connection';
import { useMessages } from '@/hooks/use-messages';
import { useRecentReceivers } from '@/hooks/use-recent-receivers';
import { useSavedSender } from '@/hooks/use-saved-sender';
import { ConnectionIndicator } from './connection-indicator';
import { MessageTable } from './message-table';
import { NewMessageDialog } from './new-message-dialog';
import { ReceiverRail } from './receiver-rail';
import { StatusFilter, type StatusFilterValue } from './status-filter';

export function Dashboard() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const param = searchParams.get('receiver');
  const receiver = param && PHONE_PATTERN.test(param) ? param : null;

  const { messages, loading, error, lastUpdatedAt, reload, upsert } = useMessages(receiver);
  const { receivers, remember } = useRecentReceivers();
  const [savedSender, saveSender] = useSavedSender();
  const connection = useConnection();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [filter, setFilter] = useState<StatusFilterValue>('all');

  const select = useCallback(
    (next: string) => {
      remember(next);
      setFilter('all');
      router.replace(`${pathname}?receiver=${encodeURIComponent(next)}`);
    },
    [remember, router, pathname],
  );

  const handleSent = useCallback(
    (message: MessageDto) => {
      setDialogOpen(false);
      saveSender(message.sender);
      remember(message.receiver, message.message);
      if (message.receiver === receiver) {
        upsert(message);
      } else {
        select(message.receiver);
      }
      toast.success('Message queued');
    },
    [saveSender, remember, receiver, upsert, select],
  );

  const counts = useMemo(() => {
    const result: Record<StatusFilterValue, number> = {
      all: messages.length,
      queued: 0,
      processing: 0,
      sent: 0,
      failed: 0,
    };
    for (const message of messages) result[message.status] += 1;
    return result;
  }, [messages]);

  const visible = filter === 'all' ? messages : messages.filter((m) => m.status === filter);

  return (
    <div className="flex h-dvh flex-col">
      <header className="flex h-14 shrink-0 items-center justify-between border-b bg-card px-6">
        <h1 className="text-lg font-semibold tracking-[-0.01em]">Messaging Dashboard</h1>
        <ConnectionIndicator lastUpdatedAt={lastUpdatedAt} />
      </header>

      <div className="flex min-h-0 flex-1">
        <ReceiverRail
          receivers={receivers}
          selected={receiver}
          onSelect={select}
          onNewMessage={() => setDialogOpen(true)}
        />

        <main className="flex min-w-0 flex-1 flex-col bg-card">
          {receiver ? (
            <>
              <div className="space-y-3 border-b px-6 pt-5 pb-4">
                <div>
                  <h2 className="text-base font-semibold tabular">{receiver}</h2>
                  <p className="text-sm text-muted-foreground">
                    Messages sent to this number, from any sender
                  </p>
                </div>
                <StatusFilter value={filter} counts={counts} onChange={setFilter} />
              </div>
              {connection !== 'live' ? (
                <p
                  role="status"
                  className="border-b bg-status-processing-bg px-6 py-2 text-sm text-status-processing-fg"
                >
                  Live updates paused. Statuses may be out of date. The list will reload when the
                  connection is back.
                </p>
              ) : null}
              <MessageTable
                messages={visible}
                loading={loading}
                error={error}
                emptyText={
                  filter === 'all'
                    ? 'No messages to this number yet.'
                    : 'No messages with this status.'
                }
                onRetry={reload}
              />
            </>
          ) : (
            <p className="m-auto max-w-sm px-6 text-center text-sm text-muted-foreground">
              Pick a receiver on the left, or send a new message.
            </p>
          )}
        </main>
      </div>

      <NewMessageDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        defaultSender={savedSender}
        defaultReceiver={receiver}
        receivers={receivers}
        onSent={handleSent}
      />
    </div>
  );
}
