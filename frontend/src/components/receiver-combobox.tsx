'use client';

import { PHONE_HINT } from '@messaging/shared';
import { useState } from 'react';
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandItem,
  CommandList,
} from '@/components/ui/command';
import { Input } from '@/components/ui/input';
import { Popover, PopoverAnchor, PopoverContent } from '@/components/ui/popover';
import type { RecentReceiver } from '@/hooks/use-recent-receivers';
import { formatShortTime } from '@/lib/format';

interface ReceiverComboboxProps {
  id: string;
  value: string;
  onChange: (value: string) => void;
  receivers: RecentReceiver[];
  invalid: boolean;
  describedBy?: string;
}

function Highlighted({ value, prefix }: { value: string; prefix: string }) {
  if (!prefix || !value.startsWith(prefix)) return <>{value}</>;
  return (
    <>
      <strong className="font-semibold">{prefix}</strong>
      {value.slice(prefix.length)}
    </>
  );
}

export function ReceiverCombobox({
  id,
  value,
  onChange,
  receivers,
  invalid,
  describedBy,
}: ReceiverComboboxProps) {
  const [open, setOpen] = useState(false);
  const typed = value.trim();
  const matches = receivers.filter((item) => item.receiver.startsWith(typed));

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <Command shouldFilter={false} className="overflow-visible bg-transparent">
        <PopoverAnchor asChild>
          <Input
            id={id}
            inputMode="numeric"
            autoComplete="off"
            placeholder="081234567890"
            value={value}
            role="combobox"
            aria-expanded={open}
            aria-controls={`${id}-list`}
            aria-invalid={invalid}
            aria-describedby={describedBy}
            onChange={(event) => {
              onChange(event.target.value);
              setOpen(true);
            }}
            onFocus={() => setOpen(true)}
            onKeyDown={(event) => {
              if (event.key === 'Escape' && open) {
                event.preventDefault();
                event.stopPropagation();
                setOpen(false);
              }
              if (event.key === 'ArrowDown' && !open) setOpen(true);
            }}
            className="h-10 tabular"
          />
        </PopoverAnchor>
        <PopoverContent
          align="start"
          sideOffset={6}
          onOpenAutoFocus={(event) => event.preventDefault()}
          onInteractOutside={(event) => {
            if (
              event.target instanceof Node &&
              document.getElementById(id)?.contains(event.target)
            ) {
              event.preventDefault();
            }
          }}
          className="w-(--radix-popover-trigger-width) rounded-xl p-0 shadow-[0_12px_32px_-8px_rgb(15_23_42/0.25)]"
        >
          <CommandList id={`${id}-list`}>
            <CommandEmpty className="px-3 py-3 text-sm text-muted-foreground">
              No receivers you&apos;ve used match.
            </CommandEmpty>
            {matches.length > 0 ? (
              <CommandGroup heading="Receivers you've used">
                {matches.map((item) => (
                  <CommandItem
                    key={item.receiver}
                    value={item.receiver}
                    onSelect={(picked) => {
                      onChange(picked);
                      setOpen(false);
                    }}
                    className="justify-between"
                  >
                    <span className="tabular">
                      <Highlighted value={item.receiver} prefix={typed} />
                    </span>
                    <span className="text-xs text-subtle-foreground tabular">
                      last {formatShortTime(item.lastUsedAt)}
                    </span>
                  </CommandItem>
                ))}
              </CommandGroup>
            ) : null}
          </CommandList>
          <p className="border-t px-3 py-2 text-xs text-muted-foreground">
            Or keep typing a new number: {PHONE_HINT}
          </p>
        </PopoverContent>
      </Command>
    </Popover>
  );
}
