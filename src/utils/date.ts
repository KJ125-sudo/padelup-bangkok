export type DemoDateOption = {
  label: string;
  isoDate: string;
  day: string;
};

function padDatePart(value: number) {
  return String(value).padStart(2, '0');
}

export function formatLocalISODate(date: Date) {
  return `${date.getFullYear()}-${padDatePart(date.getMonth() + 1)}-${padDatePart(date.getDate())}`;
}

export function getDemoDateOption(offsetDays: number, label?: string): DemoDateOption {
  const date = new Date();
  date.setHours(12, 0, 0, 0);
  date.setDate(date.getDate() + offsetDays);

  const day = date.toLocaleDateString('en-US', { weekday: 'short' }).toUpperCase();

  return {
    label: label ?? day,
    isoDate: formatLocalISODate(date),
    day
  };
}
