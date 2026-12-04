/* The sample month behind the hero, and the sums used by the calculators.
   Shared by the page, the 3D scene and the build script. */
export const OPENING = 2090;
const PAY = 1980, RENT = 1450;
const BILLS = [[3, "Groceries", 86], [4, "Phone", 45], [5, "Transit pass", 60], [8, "Electric", 72], [10, "Groceries", 94], [12, "Dinner out", 38], [17, "Groceries", 91], [18, "Internet", 55], [20, "Car insurance", 118], [22, "Student loan", 210], [24, "Groceries", 88], [26, "Gym", 30], [27, "Birthday gift", 50]];
const WEEK = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

export const money = (n, d = 0) => (n < 0 ? "−" : "") + "$" + Math.abs(n).toLocaleString("en-US", { minimumFractionDigits: d, maximumFractionDigits: d });

/* June, starting on a Monday. Returns the balance at the end of each day. */
export function plan({ rent = false, repair = false, save = false } = {}) {
  let bal = OPENING;
  const days = Array.from({ length: 30 }, (_, i) => {
    const n = i + 1, ev = [];
    if (n === 15 || n === 30) { ev.push(["Payday", PAY, "pay"]); if (save) ev.push(["To savings", -150, "save"]); }
    if (n === (rent ? 16 : 1)) ev.push(["Rent", -RENT, "rent"]);
    if (repair && n === 9) ev.push(["Car repair", -420, "repair"]);
    BILLS.forEach(([d, t, a]) => d === n && ev.push([t, -a, "bill"]));
    bal += ev.reduce((s, e) => s + e[1], 0);
    return { n, week: WEEK[i % 7], bal, ev };
  });
  const low = days.reduce((a, b) => b.bal < a.bal ? b : a);
  return { days, low, under: days.filter(d => d.bal < 0).length };
}

/* Interest is added monthly. Contributions go in at the end of each month. */
export function savings(start, monthly, rate, years) {
  const r = rate / 1200, rows = [{ paid: start, total: start }];
  let total = start, paid = start;
  for (let m = 1; m <= years * 12; m++) { total += total * r + monthly; paid += monthly; if (m % 12 === 0) rows.push({ paid, total }); }
  return { paid, total, interest: total - paid, rows };
}

/* A fixed-rate loan with equal monthly payments. */
export function loan(amount, rate, years) {
  const n = years * 12, r = rate / 1200, pay = r ? amount * r / (1 - Math.pow(1 + r, -n)) : amount / n;
  let left = amount; const rows = [{ left: amount, interest: 0 }]; let interest = 0;
  for (let m = 1; m <= n; m++) { const i = left * r; interest += i; left = Math.max(0, left - (pay - i)); if (m % 12 === 0) rows.push({ left, interest }); }
  return { pay, total: pay * n, interest: pay * n - amount, rows };
}

/* One year with a credit card: rewards, less the annual fee, less interest on a balance you carry. */
export const card = (spend, reward, fee, carried, apr) => ({ rewards: spend * 12 * reward / 100, fee, interest: carried * apr / 100, net: spend * 12 * reward / 100 - fee - carried * apr / 100 });
