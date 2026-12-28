// Калькулятор оцінки: змінюй input і дивись, що вирішує архітектуру
const input = { users: 5_000_000, actionsPerDay: 20, readShare: 0.95, recordBytes: 500, years: 3, peak: 4 };

const total = input.users * input.actionsPerDay;
const avg = total / 86_400;
const writesPerDay = total * (1 - input.readShare);
const storageTB = (writesPerDay * 365 * input.years * input.recordBytes) / 1e12;
const peakReads = avg * input.peak * input.readShare;

console.log('середній потік  ', Math.round(avg), 'запитів/с');
console.log('пік             ', Math.round(avg * input.peak), 'запитів/с');
console.log('записів на піку ', Math.round(avg * input.peak * (1 - input.readShare)), '/с');
console.log('сховище         ', storageTB.toFixed(1), 'ТБ за', input.years, 'р.');
for (const hit of [0, 0.8, 0.95, 0.99]) {
  console.log(`кеш ${String(hit * 100).padStart(2)} % → до бази`, Math.round(peakReads * (1 - hit)), 'читань/с');
}
