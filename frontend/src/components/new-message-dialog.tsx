'use client';

import {
  MESSAGE_MAX_LENGTH,
  PHONE_HINT,
  PHONE_PATTERN,
  SAME_NUMBER_HINT,
  type MessageDto,
} from '@messaging/shared';
import { Loader2Icon } from 'lucide-react';
import { useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import type { RecentReceiver } from '@/hooks/use-recent-receivers';
import { errorMessages, sendMessage } from '@/lib/api-client';
import { ReceiverCombobox } from './receiver-combobox';

interface NewMessageDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  defaultSender: string;
  defaultReceiver: string | null;
  receivers: RecentReceiver[];
  onSent: (message: MessageDto) => void;
}

interface FieldErrors {
  sender?: string;
  receiver?: string;
  message?: string;
}

export function NewMessageDialog(props: NewMessageDialogProps) {
  return (
    <Dialog open={props.open} onOpenChange={props.onOpenChange}>
      {props.open ? <NewMessageForm {...props} /> : null}
    </Dialog>
  );
}

function NewMessageForm({
  onOpenChange,
  defaultSender,
  defaultReceiver,
  receivers,
  onSent,
}: NewMessageDialogProps) {
  const [sender, setSender] = useState(defaultSender);
  const [receiver, setReceiver] = useState(defaultReceiver ?? '');
  const [message, setMessage] = useState('');
  const [errors, setErrors] = useState<FieldErrors>({});
  const [submitError, setSubmitError] = useState<string[] | null>(null);
  const [sending, setSending] = useState(false);
  const attempt = useRef<{ fingerprint: string; key: string } | null>(null);

  async function submit() {
    const input = { sender: sender.trim(), receiver: receiver.trim(), message: message.trim() };
    const next: FieldErrors = {};
    if (!PHONE_PATTERN.test(input.sender)) next.sender = PHONE_HINT;
    if (!PHONE_PATTERN.test(input.receiver)) next.receiver = PHONE_HINT;
    else if (input.receiver === input.sender) next.receiver = SAME_NUMBER_HINT;
    if (!input.message) next.message = 'Write a message first';
    setErrors(next);
    setSubmitError(null);
    if (Object.keys(next).length > 0) return;

    const fingerprint = JSON.stringify(input);
    if (attempt.current?.fingerprint !== fingerprint) {
      attempt.current = { fingerprint, key: crypto.randomUUID() };
    }

    setSending(true);
    try {
      onSent(await sendMessage(input, attempt.current.key));
    } catch (cause) {
      setSubmitError(errorMessages(cause));
    } finally {
      setSending(false);
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void submit();
  }

  function handleKeyDown(event: KeyboardEvent<HTMLFormElement>) {
    if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) {
      event.preventDefault();
      void submit();
    }
  }

  const senderHint = errors.sender ?? 'Saved on this device';
  const receiverHint =
    errors.receiver ??
    (defaultReceiver && receiver === defaultReceiver ? 'From the selected receiver' : null);

  return (
    <DialogContent className="top-[12vh] max-w-[512px] translate-y-0 gap-0 overflow-hidden rounded-xl p-0 shadow-[0_24px_48px_-12px_rgb(15_23_42/0.3)] sm:max-w-[512px]">
      <form onSubmit={handleSubmit} onKeyDown={handleKeyDown} noValidate>
        <DialogHeader className="px-6 pt-5 pb-4">
          <DialogTitle className="text-base">New message</DialogTitle>
          <DialogDescription className="sr-only">
            Send a message to a receiver number.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-5 px-6 pb-6">
          <div className="space-y-1.5">
            <Label htmlFor="sender">Sender</Label>
            <Input
              id="sender"
              inputMode="numeric"
              autoComplete="tel"
              placeholder="081234567890"
              value={sender}
              onChange={(event) => setSender(event.target.value)}
              aria-invalid={Boolean(errors.sender)}
              aria-describedby="sender-hint"
              className="h-10 tabular"
            />
            <p
              id="sender-hint"
              className={
                errors.sender ? 'text-xs text-status-failed-note' : 'text-xs text-muted-foreground'
              }
            >
              {senderHint}
            </p>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="receiver">Receiver</Label>
            <ReceiverCombobox
              id="receiver"
              value={receiver}
              onChange={setReceiver}
              receivers={receivers}
              invalid={Boolean(errors.receiver)}
              describedBy={receiverHint ? 'receiver-hint' : undefined}
            />
            {receiverHint ? (
              <p
                id="receiver-hint"
                className={
                  errors.receiver
                    ? 'text-xs text-status-failed-note'
                    : 'text-xs text-muted-foreground'
                }
              >
                {receiverHint}
              </p>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <div className="flex items-baseline justify-between">
              <Label htmlFor="message">Message</Label>
              <span className="text-xs text-muted-foreground tabular">
                {message.length} / {MESSAGE_MAX_LENGTH}
              </span>
            </div>
            <Textarea
              id="message"
              rows={4}
              maxLength={MESSAGE_MAX_LENGTH}
              placeholder="Your order has shipped."
              value={message}
              onChange={(event) => setMessage(event.target.value)}
              aria-invalid={Boolean(errors.message)}
              aria-describedby={errors.message ? 'message-error' : undefined}
              className="min-h-28 resize-y"
            />
            {errors.message ? (
              <p id="message-error" className="text-xs text-status-failed-note">
                {errors.message}
              </p>
            ) : null}
          </div>

          {submitError ? (
            <ul
              role="alert"
              className="space-y-1 rounded-lg bg-status-failed-bg px-3 py-2 text-sm text-status-failed-fg ring-1 ring-inset ring-status-failed-ring"
            >
              {submitError.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
          ) : null}
        </div>

        <DialogFooter className="flex-row items-center justify-between gap-3 border-t bg-background px-6 py-3 sm:justify-between">
          <span className="text-xs text-muted-foreground">Ctrl ↵ to send · Esc to close</span>
          <div className="flex gap-2">
            <Button type="button" variant="secondary" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={sending}>
              {sending ? <Loader2Icon aria-hidden className="animate-spin" /> : null}
              {sending ? 'Sending' : 'Send message'}
            </Button>
          </div>
        </DialogFooter>
      </form>
    </DialogContent>
  );
}
