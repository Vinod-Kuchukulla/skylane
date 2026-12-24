import { cities, cabins, services } from '../data/schedule.js';

const codes = Object.keys(cities);
export function today() {
  const now = new Date();
  return [now.getFullYear(), String(now.getMonth()+1).padStart(2,'0'), String(now.getDate()).padStart(2,'0')].join('-');
}
export function addDays(date, days) {
  return new Date(Date.parse(date) + days * 86400000).toISOString().slice(0,10);
}
function validDate(date) {
  return typeof date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(date) &&
    Number.isFinite(Date.parse(date)) && addDays(date,0) === date;
}
export function validate(q, minDate = addDays(today(),1)) {
  if (!codes.includes(q.from) || !codes.includes(q.to) || q.from === q.to)
    return 'Choose two different cities.';
  if (!validDate(q.date) || q.date < minDate) return 'Choose a departure from tomorrow onwards.';
  if (q.back !== '' && (!validDate(q.back) || q.back <= q.date))
    return 'Choose a return after your departure day.';
  if (!Number.isInteger(q.count) || q.count < 1 || q.count > 6 || !Object.hasOwn(cabins,q.cabin))
    return 'Choose 1–6 passengers and a valid cabin.';
  return '';
}
export function clock(minutes) {
  return String(Math.floor(minutes/60)).padStart(2,'0')+':'+String(minutes%60).padStart(2,'0');
}
export const money = value => '₹'+value.toLocaleString('en-IN');

// Use stable sample prices so a repeated search gives the same quote.
export function flights(q, inbound = false) {
  const [from,to,date] = inbound ? [q.to,q.from,q.back] : [q.from,q.to,q.date];
  const route = codes.indexOf(from)*10 + codes.indexOf(to);
  const seed = (route*13 + Number(date.slice(-2))) % 11;
  return services.map((s,index) => {
    const minutes = 90 + seed*5 + s.extra;
    const fare = Math.round((2499 + seed*185 + s.premium)*cabins[q.cabin]);
    return { from,to,date,index,minutes,fare,airline:s.airline,
      number:s.code+' '+(100+route*5+index), depart:clock(s.depart), arrive:clock(s.depart+minutes) };
  });
}
export function itinerary(q, picks) {
  const error = validate(q,'2000-01-01');
  if (error) throw new Error(error);
  const legs = (q.back ? [false,true] : [false]).map((back,i)=>{
    if (!Number.isInteger(picks[i]) || !services[picks[i]]) throw new Error('Select each flight');
    return flights(q,back)[picks[i]];
  });
  return { legs, total:legs.reduce((sum,leg)=>sum+leg.fare*q.count,0) };
}
