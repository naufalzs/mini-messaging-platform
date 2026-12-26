'use client';

import { PHONE_HINT, PHONE_PATTERN } from '@messaging/shared';
import { PlusIcon, SearchIcon } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import type { RecentReceiver } from '@/hooks/use-recent-receivers';
import { formatShortTime } from '@/lib/format';
import { cn } from '@/lib/utils';
import { ReceiverCombobox } from './receiver-combobox';

interface ReceiverRailProps {
  receivers: RecentReceiver[];
  selected: string | null;
  onSelect: (receiver: string) => void;
  onNewMessage: () => void;
}

export function ReceiverRail({ receivers, selected, onSelect, onNewMessage }: ReceiverRailProps) {
  const [draft, setDraft] = useState('');
  const [error, setError] = useState<string | null>(null);

  function open(receiver: string) {
    if (!PHONE_PATTERN.test(receiver)) {
      setError(PHONE_HINT);
      return;
    }
    setError(null);
    setDraft('');
    onSelect(receiver);
  }

  return (
    <aside className="flex min-h-0 w-80 shrink-0 flex-col border-r bg-card">
      <div className="space-y-3 border-b p-4">
        <Button className="w-full" onClick={onNewMessage}>
          <PlusIcon aria-hidden />
          New message
        </Button>
        <div>
          <label htmlFor="open-receiver" className="sr-only">
            Open a receiver number
          </label>
          <ReceiverCombobox
            id="open-receiver"
            value={draft}
            onChange={(value) => {
              setDraft(value);
              setError(null);
            }}
            onPick={open}
            receivers={receivers}
            invalid={Boolean(error)}
            describedBy={error ? 'open-receiver-error' : undefined}
            placeholder="Open a receiver number"
            addLabel="Open number"
            icon={<SearchIcon aria-hidden />}
          />
          {error ? (
            <p id="open-receiver-error" className="mt-1.5 text-xs text-status-failed-note">
              {error}
            </p>
          ) : null}
        </div>
      </div>
      <p className="px-4 pt-4 pb-2 text-xs font-medium text-muted-foreground">
        Receivers you&apos;ve used
      </p>
      <ScrollArea className="min-h-0 flex-1">
        {receivers.length === 0 ? (
          <p className="px-4 py-6 text-sm text-muted-foreground">
            Numbers you send to or open will appear here.
          </p>
        ) : (
          <ul className="space-y-1 px-2 pb-4">
            {receivers.map((item) => {
              const active = item.receiver === selected;
              return (
                <li key={item.receiver}>
                  <button
                    type="button"
                    onClick={() => onSelect(item.receiver)}
                    aria-current={active ? 'true' : undefined}
                    className={cn(
                      'w-full rounded-lg p-3 text-left transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring',
                      active && 'bg-accent ring-1 ring-inset ring-ring hover:bg-accent',
                    )}
                  >
                    <span className="flex items-baseline justify-between gap-2">
                      <span
                        className={cn(
                          'text-sm font-semibold tabular',
                          active ? 'text-accent-foreground' : 'text-foreground',
                        )}
                      >
                        {item.receiver}
                      </span>
                      <span className="text-xs text-subtle-foreground tabular">
                        {formatShortTime(item.lastUsedAt)}
                      </span>
                    </span>
                    {item.preview ? (
                      <span className="mt-0.5 block truncate text-sm text-muted-foreground">
                        {item.preview}
                      </span>
                    ) : null}
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </ScrollArea>
    </aside>
  );
}
