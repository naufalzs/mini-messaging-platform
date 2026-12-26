'use client';

import { PlusIcon } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { Command, CommandGroup, CommandItem, CommandList } from '@/components/ui/command';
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
  placeholder?: string;
  addLabel?: string;
  icon?: ReactNode;
  onPick?: (receiver: string) => void;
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
  placeholder = '081234567890',
  addLabel = 'Add new number',
  icon,
  onPick,
}: ReceiverComboboxProps) {
  const [open, setOpen] = useState(false);
  const typed = value.trim();
  const matches = receivers.filter((item) => item.receiver.startsWith(typed));
  const canAdd = typed !== '' && !receivers.some((item) => item.receiver === typed);
  const showList = open && (canAdd || matches.length > 0);

  function pick(receiver: string) {
    if (onPick) onPick(receiver);
    else onChange(receiver);
    setOpen(false);
  }

  return (
    <Popover open={showList} onOpenChange={setOpen}>
      <Command shouldFilter={false} className="overflow-visible bg-transparent">
        <PopoverAnchor asChild>
          <div className="relative">
            {icon ? (
              <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-muted-foreground [&_svg]:size-4">
                {icon}
              </span>
            ) : null}
            <Input
              id={id}
              inputMode="numeric"
              autoComplete="off"
              placeholder={placeholder}
              value={value}
              role="combobox"
              aria-expanded={showList}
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
              className={icon ? 'h-10 pl-9 tabular' : 'h-10 tabular'}
            />
          </div>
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
            {canAdd ? (
              <CommandGroup>
                <CommandItem value={`add:${typed}`} onSelect={() => pick(typed)}>
                  <PlusIcon aria-hidden />
                  <span>
                    {addLabel} <span className="font-semibold tabular">{typed}</span>
                  </span>
                </CommandItem>
              </CommandGroup>
            ) : null}
            {matches.length > 0 ? (
              <CommandGroup heading="Receivers you've used">
                {matches.map((item) => (
                  <CommandItem
                    key={item.receiver}
                    value={item.receiver}
                    onSelect={pick}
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
        </PopoverContent>
      </Command>
    </Popover>
  );
}
