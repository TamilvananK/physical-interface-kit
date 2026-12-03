const units = ["B", "KiB", "MiB", "GiB"] as const;

export function formatBytes(bytes: number, round = Math.ceil): string {
  let amount = bytes;
  let unit = 0;
  while (amount >= 1024 && unit < units.length - 1) {
    amount /= 1024;
    unit++;
  }
  const precision = unit >= 2 ? 10 : 1;
  return `${round(amount * precision) / precision} ${units[unit]}`;
}
