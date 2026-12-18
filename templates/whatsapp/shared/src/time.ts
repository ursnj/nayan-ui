export function clockTime(time: number) {
  const date = new Date(time);
  const hour = date.getHours();
  return (hour % 12 || 12) + ':' + String(date.getMinutes()).padStart(2, '0') + (hour < 12 ? ' AM' : ' PM');
}

export function dayLabel(time: number) {
  const date = new Date(time);
  const today = new Date();
  if (today.toDateString() === date.toDateString()) return 'Today';
  today.setDate(today.getDate() - 1);
  if (today.toDateString() === date.toDateString()) return 'Yesterday';
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    ...(date.getFullYear() === today.getFullYear() ? {} : { year: 'numeric' })
  });
}

export function threadTime(time: number) {
  const label = dayLabel(time);
  return label === 'Today' ? clockTime(time) : label;
}
