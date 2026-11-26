export function clamp(value: number, min: number, max: number): number {
  return value < min ? min : value > max ? max : value;
}

export function round1(value: number): number {
  return Math.round(value * 10) / 10;
}

export function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

export function sum(list: readonly number[]): number {
  let s = 0;
  for (const v of list) s += v;
  return s;
}

export function roundMoney(value: number): number {
  if (value >= 1e9) return Math.round(value / 1e7) * 1e7;
  if (value >= 1e7) return Math.round(value / 1e6) * 1e6;
  return Math.round(value / 1e4) * 1e4;
}

export function commas(value: number): string {
  const neg = value < 0;
  const digits = String(Math.round(Math.abs(value)));
  let out = '';
  for (let i = 0; i < digits.length; i += 1) {
    if (i > 0 && (digits.length - i) % 3 === 0) out += ',';
    out += digits[i];
  }
  return neg ? `-${out}` : out;
}

export function formatMoney(value: number): string {
  if (value >= 1e12) {
    const jo = Math.round(value / 1e11) / 10;
    return `${jo}조 원`;
  }
  if (value >= 1e8) {
    const eok = value / 1e8;
    return `${eok >= 100 ? commas(Math.round(eok)) : Math.round(eok * 10) / 10}억 원`;
  }
  if (value >= 1e4) return `${commas(Math.round(value / 1e4))}만 원`;
  return `${commas(value)}원`;
}

export function josa(
  word: string,
  pair: '을를' | '이가' | '은는' | '과와',
): string {
  const code = word.charCodeAt(word.length - 1) - 0xac00;
  const batchim = code >= 0 && code <= 11171 && code % 28 !== 0;
  return word + pair[batchim ? 0 : 1];
}

export class EngineError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'EngineError';
  }
}
