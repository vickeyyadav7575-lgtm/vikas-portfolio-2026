/* Sums shared by the pages, the calculators and the build script. */
export const money = (n, d = 0) => (n < 0 ? "−" : "") + "$" + Math.abs(n).toLocaleString("en-US", { minimumFractionDigits: d, maximumFractionDigits: d });

/* A fixed-rate loan with equal monthly payments. left[m] is the balance after m payments. */
export function loan(amount, apr, months) {
  const r = apr / 1200, pay = r ? amount * r / (1 - Math.pow(1 + r, -months)) : amount / months, left = [amount];
  for (let m = 1, b = amount; m <= months; m++) { b = Math.max(0, b * (1 + r) - pay); left.push(m === months ? 0 : b); }
  return { pay, total: pay * months, interest: pay * months - amount, left };
}
/* What the car is worth after m months if it loses the same share of its value every year. */
export const worth = (price, yearly, m) => price * Math.pow(1 - yearly / 100, m / 12);

/* The months in which more is owed than the car is worth. */
export const under = (left, price, yearly) => left.map((b, m) => b - worth(price, yearly, m)).reduce((o, gap, m) => { if (gap > .5) { o.count++; o.last = m; if (gap > o.most) { o.most = gap; o.at = m; } } return o; }, { count: 0, last: 0, most: 0, at: 0 });
