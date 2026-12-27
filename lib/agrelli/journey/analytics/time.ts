/** UTC gregoriano proléptico, anos 0000–9999; nenhuma conversão por Date/float. */
const DAY_US = 86_400_000_000n;
const MONTH_DAYS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31] as const;
const leap = (year: bigint) => year % 4n === 0n && (year % 100n !== 0n || year % 400n === 0n);
const daysBeforeYear = (year: bigint) => 365n * year + (year + 3n) / 4n - (year + 99n) / 100n + (year + 399n) / 400n;
const EPOCH_DAYS = daysBeforeYear(1970n);
const MIN_US = -EPOCH_DAYS * DAY_US;
const MAX_US = (daysBeforeYear(10000n) - EPOCH_DAYS) * DAY_US - 1n;

function monthDays(year: bigint, month: number): bigint {
  return BigInt(MONTH_DAYS[month - 1]!) + (month === 2 && leap(year) ? 1n : 0n);
}

export function assertUtcMicrosecondsRange(value: bigint): void {
  if (value < MIN_US || value > MAX_US) throw new Error("timestamp_out_of_range");
}

export function parseUtcMicroseconds(value: string): bigint {
  const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})(?:\.(\d{1,6}))?Z$/.exec(value);
  if (!match) throw new Error("timestamp_invalid");
  const year = BigInt(match[1]!);
  const month = Number(match[2]!); // inteiro de dois dígitos, nunca a fração temporal
  const day = BigInt(match[3]!);
  const hour = BigInt(match[4]!);
  const minute = BigInt(match[5]!);
  const second = BigInt(match[6]!);
  if (month < 1 || month > 12 || day < 1n || day > monthDays(year, month) || hour > 23n || minute > 59n || second > 59n) throw new Error("timestamp_invalid");
  let days = daysBeforeYear(year) - EPOCH_DAYS + day - 1n;
  for (let m = 1; m < month; m++) days += monthDays(year, m);
  const fraction = BigInt((match[7] ?? "").padEnd(6, "0"));
  return days * DAY_US + (hour * 3600n + minute * 60n + second) * 1_000_000n + fraction;
}

/** Forma canônica de seis casas; não coloca BigInt no JSON. */
export function formatUtcMicroseconds(value: bigint): string {
  assertUtcMicrosecondsRange(value);
  // Divisão floor: -1us pertence ao dia anterior, não ao dia do epoch.
  const epochDays = value >= 0n ? value / DAY_US : (value - DAY_US + 1n) / DAY_US;
  const civilDays = epochDays + EPOCH_DAYS;
  let low = 0n;
  let high = 10000n;
  while (high - low > 1n) {
    const mid = (low + high) / 2n;
    if (daysBeforeYear(mid) <= civilDays) low = mid; else high = mid;
  }
  let dayOfYear = civilDays - daysBeforeYear(low);
  let month = 1;
  while (dayOfYear >= monthDays(low, month)) {
    dayOfYear -= monthDays(low, month);
    month++;
  }
  const withinDay = value - epochDays * DAY_US;
  const seconds = withinDay / 1_000_000n;
  const pad = (n: bigint | number, width = 2) => n.toString().padStart(width, "0");
  return `${pad(low, 4)}-${pad(month)}-${pad(dayOfYear + 1n)}T${pad(seconds / 3600n)}:${pad(seconds / 60n % 60n)}:${pad(seconds % 60n)}.${pad(withinDay % 1_000_000n, 6)}Z`;
}

/** Compara o decimal JSON de elapsed_ms por razão inteira, sem arredondá-lo. */
export function isPositiveMillisecondsBelow(value: number, limitUs: bigint): boolean {
  if (!Number.isFinite(value) || value <= 0) return false;
  const [mantissa, exponent = "0"] = value.toString().toLowerCase().split("e");
  const [whole, fraction = ""] = mantissa!.split(".");
  const coefficient = BigInt(whole! + fraction);
  const power = BigInt(exponent) - BigInt(fraction.length) + 3n;
  return power >= 0n ? coefficient * 10n ** power < limitUs : coefficient < limitUs * 10n ** -power;
}
