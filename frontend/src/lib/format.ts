const timeFormat = new Intl.DateTimeFormat(undefined, {
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hour12: false,
});
const shortTimeFormat = new Intl.DateTimeFormat(undefined, {
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
});
const fullFormat = new Intl.DateTimeFormat(undefined, { dateStyle: 'full', timeStyle: 'medium' });

export const formatTime = (value: string | number | Date) => timeFormat.format(new Date(value));
export const formatShortTime = (value: string | number | Date) =>
  shortTimeFormat.format(new Date(value));
export const formatFullDate = (value: string | number | Date) => fullFormat.format(new Date(value));
