const LN2 = 0.6931471805599453;

export function dexp(x: number): number {
  if (x === 0) return 1;
  if (x > 60) x = 60;
  if (x < -60) return 0;
  let r = x;
  let k = 0;
  while (r > 0.125 || r < -0.125) {
    r /= 2;
    k += 1;
  }
  let term = 1;
  let sum = 1;
  for (let i = 1; i <= 14; i += 1) {
    term = (term * r) / i;
    sum += term;
  }
  for (let i = 0; i < k; i += 1) sum *= sum;
  return sum;
}

export function dln(x: number): number {
  if (!(x > 0)) return -Infinity;
  let m = x;
  let e = 0;
  while (m >= 1.5) {
    m /= 2;
    e += 1;
  }
  while (m < 0.75) {
    m *= 2;
    e -= 1;
  }
  const y = (m - 1) / (m + 1);
  const y2 = y * y;
  let term = y;
  let sum = 0;
  for (let i = 1; i <= 41; i += 2) {
    sum += term / i;
    term *= y2;
  }
  return 2 * sum + e * LN2;
}

export function dpow2(x: number): number {
  return dexp(x * LN2);
}

export function sigmoid(x: number): number {
  return 1 / (1 + dexp(-x));
}
