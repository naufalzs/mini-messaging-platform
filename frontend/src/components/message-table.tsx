'use client';

import type { MessageDto } from '@messaging/shared';
import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { formatFullDate, formatTime } from '@/lib/format';
import { cn } from '@/lib/utils';
import { StatusBadge } from './status-badge';

interface MessageTableProps {
  messages: MessageDto[];
  loading: boolean;
  error: string[] | null;
  emptyText: string;
  onRetry: () => void;
}

function useStableOrder(messages: MessageDto[], frozen: boolean): MessageDto[] {
  const order = useRef<string[]>([]);
  const byId = new Map(messages.map((message) => [message.id, message]));
  if (!frozen) {
    order.current = messages.map((message) => message.id);
    return messages;
  }
  const kept = order.current.filter((id) => byId.has(id));
  const added = messages.filter((message) => !kept.includes(message.id)).map((m) => m.id);
  order.current = [...added, ...kept];
  return order.current.map((id) => byId.get(id)!);
}

function useFlashingRows(messages: MessageDto[]): Set<string> {
  const previous = useRef(new Map<string, string>());
  const [flashing, setFlashing] = useState<Set<string>>(new Set());

  useEffect(() => {
    const changed = messages
      .filter((message) => {
        const before = previous.current.get(message.id);
        return before !== undefined && before !== message.status;
      })
      .map((message) => message.id);
    previous.current = new Map(messages.map((message) => [message.id, message.status]));
    if (changed.length === 0) return;
    setFlashing((current) => new Set([...current, ...changed]));
    const timer = setTimeout(() => {
      setFlashing((current) => {
        const next = new Set(current);
        changed.forEach((id) => next.delete(id));
        return next;
      });
    }, 1000);
    return () => clearTimeout(timer);
  }, [messages]);

  return flashing;
}

const HEAD =
  'sticky top-0 z-10 bg-background px-4 py-2.5 text-left text-xs font-medium text-muted-foreground';
const CELL = 'px-4 py-3.5 align-top';

export function MessageTable({ messages, loading, error, emptyText, onRetry }: MessageTableProps) {
  const [hovered, setHovered] = useState(false);
  const rows = useStableOrder(messages, hovered);
  const flashing = useFlashingRows(messages);

  if (error) {
    return (
      <div
        role="alert"
        className="m-6 flex items-start justify-between gap-4 rounded-lg bg-status-failed-bg px-4 py-3 text-sm text-status-failed-fg ring-1 ring-inset ring-status-failed-ring"
      >
        <ul className="space-y-1">
          {error.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
        <Button variant="secondary" size="sm" onClick={onRetry}>
          Retry
        </Button>
      </div>
    );
  }

  if (loading && messages.length === 0) {
    return (
      <div className="space-y-3 p-6" aria-busy="true" aria-label="Loading messages">
        {Array.from({ length: 5 }, (_, index) => (
          <Skeleton key={index} className="h-10 w-full" />
        ))}
      </div>
    );
  }

  if (messages.length === 0) {
    return <p className="px-6 py-16 text-center text-sm text-muted-foreground">{emptyText}</p>;
  }

  return (
    <div
      className="min-h-0 flex-1 overflow-auto"
      onPointerEnter={() => setHovered(true)}
      onPointerLeave={() => setHovered(false)}
    >
      <Table>
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            <TableHead scope="col" className={cn(HEAD, 'pl-6')}>
              Created at
            </TableHead>
            <TableHead scope="col" className={HEAD}>
              Sender
            </TableHead>
            <TableHead scope="col" className={HEAD}>
              Receiver
            </TableHead>
            <TableHead scope="col" className={HEAD}>
              Message
            </TableHead>
            <TableHead scope="col" className={HEAD}>
              Status
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody className="bg-card">
          {rows.map((message) => (
            <TableRow
              key={message.id}
              className={cn(
                'border-b last:border-b-0',
                flashing.has(message.id) && 'animate-row-flash',
              )}
            >
              <TableCell
                className={cn(CELL, 'pl-6 whitespace-nowrap text-muted-foreground tabular')}
              >
                <Tooltip>
                  <TooltipTrigger asChild>
                    <time dateTime={message.createdAt} className="cursor-default">
                      {formatTime(message.createdAt)}
                    </time>
                  </TooltipTrigger>
                  <TooltipContent>{formatFullDate(message.createdAt)}</TooltipContent>
                </Tooltip>
              </TableCell>
              <TableCell className={cn(CELL, 'whitespace-nowrap text-muted-foreground tabular')}>
                {message.sender}
              </TableCell>
              <TableCell className={cn(CELL, 'whitespace-nowrap text-muted-foreground tabular')}>
                {message.receiver}
              </TableCell>
              <TableCell className={cn(CELL, 'max-w-[44ch] break-words whitespace-pre-wrap')}>
                {message.message}
              </TableCell>
              <TableCell className={cn(CELL, 'whitespace-nowrap')}>
                <StatusBadge status={message.status} failureReason={message.failureReason} />
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
