import { cities, destinations, cabins } from '../data/schedule.js';
import { addDays, today, validate, flights, itinerary, money } from './flights.js';
import { loadTrips, saveTrips } from './storage.js';

const $ = selector => document.querySelector(selector);
const dialog = $('dialog');
const from = $('#from'), to = $('#to'), date = $('#date'), back = $('#back');
const paths = {
  search:'M18 10a8 8 0 1 1-16 0 8 8 0 1 1 16 0M16 16l6 6',
  bag:'M3 7h18v13H3zM9 7V4h6v3M7 7v13M17 7v13',
  swap:'M3 8h17l-4-4M21 16H4l4 4',
  user:'M16 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0M4 21a8 7 0 0 1 16 0',
  arrow:'M3 12h18m-7-7 7 7-7 7', close:'M6 6l12 12M6 18 18 6'
};
const icon = name => `<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[name]}"/></svg>`;
document.querySelectorAll('[data-icon]').forEach(el => el.innerHTML = icon(el.dataset.icon));
const format = (value, options = {day:'numeric', month:'short', year:'numeric'}) =>
  value ? new Date(value+'T12:00:00').toLocaleDateString('en-IN',options) : '';
const weekday = value => format(value,{weekday:'long'});
const passengers = n => n + (n===1 ? ' passenger' : ' passengers');
let query, picks = [], inbound = false;
const trips = loadTrips();

for (const [code, city] of Object.entries(cities)) {
  from.add(new Option(city,code));
  to.add(new Option(city,code));
}
to.value = 'BOM';
for (let i=1; i<=6; i++) $('#count').add(new Option(passengers(i),i));
for (const cabin of Object.keys(cabins)) $('#cabin').add(new Option(cabin,cabin));
date.min = addDays(today(),1);
date.value = addDays(today(),7);

function readForm() {
  return { from:from.value, to:to.value, date:date.value, back:back.disabled ? '' : back.value,
    count:Number($('#count').value), cabin:$('#cabin').value };
}
function refresh() {
  $('#results').hidden = true;
  $('#error').textContent = '';
  $('#origin').textContent = from.value;
  $('#destination').textContent = to.value;
  $('#day').textContent = weekday(date.value);
  if (date.value) {
    back.min = addDays(date.value,1);
    if (!back.disabled && back.value < back.min) back.value = addDays(date.value,4);
  }
  $('#backDay').textContent = back.disabled ? 'Optional' : weekday(back.value);
  showDestinations();
}
function setRound(enabled) {
  $('#one').setAttribute('aria-pressed',!enabled);
  $('#round').setAttribute('aria-pressed',enabled);
  back.disabled = back.hidden = !enabled;
  back.required = enabled;
  $('#enableReturn').hidden = enabled;
  refresh();
}
$('#one').onclick = () => setRound(false);
$('#round').onclick = $('#enableReturn').onclick = () => setRound(true);
$('#swap').onclick = () => {
  [from.value,to.value] = [to.value,from.value];
  refresh();
};
$('#search').onchange = refresh;
function showDestinations() {
  const q = readForm();
  const list = destinations.filter(([code]) => code!==q.from);
  $('#hint').textContent = 'One-way fares from '+cities[q.from]+' per passenger · '+q.cabin;
  $('#cards').innerHTML = list.map(([code,name,image]) => {
    const options = flights({...q, to:code, date:q.date || date.min});
    const cheapest = Math.min(...options.map(f => f.fare));
    return `<button class="destination" data-city="${code}">
      <img src="/assets/${image}.webp" alt="">
      <span class="row between caption"><span><b>${name}</b><small>From ${money(cheapest)}</small></span>
      <i>${icon('arrow')}</i></span></button>`;
  }).join('');
}
$('#cards').onclick = event => {
  const card = event.target.closest('[data-city]');
  if (!card) return;
  to.value = card.dataset.city;
  refresh();
  $('#search').requestSubmit();
};
$('#search').onsubmit = event => {
  event.preventDefault();
  query = readForm();
  const error = validate(query);
  $('#error').textContent = error;
  if (error) {
    $('#search').scrollIntoView();
    return;
  }
  picks = [];
  inbound = false;
  showFlights();
};

function showFlights() {
  const list = flights(query,inbound);
  if ($('#sort').value==='price') list.sort((a,b)=>a.fare-b.fare);
  if ($('#sort').value==='fast') list.sort((a,b)=>a.minutes-b.minutes);
  const first = list[0];
  $('#results').hidden = false;
  $('#route').textContent = cities[first.from]+' → '+cities[first.to];
  $('#summary').textContent = (inbound?'Choose return':'Choose departure')+' · '+format(first.date)+
    ' · '+passengers(query.count)+' · '+query.cabin+' · Prices for all passengers';
  $('#choices').innerHTML = (inbound?'<button id="edit" class="outline">Change outbound flight</button>':'')+
    list.map(f=>`<article class="flight panel">
      <div><b>${f.airline}</b><small>${f.number}</small></div>
      <div class="row timeline">
        <div><strong>${f.depart}</strong><small>${f.from}</small></div>
        <div class="path">${Math.floor(f.minutes/60)}h ${f.minutes%60}m · Nonstop</div>
        <div><strong>${f.arrive}</strong><small>${f.to}</small></div>
      </div>
      <div class="fare"><strong>${money(f.fare*query.count)}</strong><small>One way</small></div>
      <button class="primary" data-flight="${f.index}">Select</button>
    </article>`).join('');
  $('#route').focus({preventScroll:true});
  $('#results').scrollIntoView({block:'start'});
}
$('#sort').onchange = showFlights;
$('#choices').onclick = event => {
  if (event.target.id==='edit') {
    inbound = false;
    picks = [];
    showFlights();
    return;
  }
  const button = event.target.closest('[data-flight]');
  if (!button) return;
  picks[inbound ? 1 : 0] = Number(button.dataset.flight);
  if (query.back && !inbound) {
    inbound = true;
    showFlights();
  } else {
    panel('Review your trip', ticket({q:query,picks})+
      '<p>Simulation only. No payment or airline reservation will be made.</p><button class="primary" id="confirm">Confirm demo booking</button>');
    $('#confirm').onclick = confirmTrip;
  }
};

function panel(title,content) {
  dialog.innerHTML = `<div class="row between"><h2 id="title">${title}</h2>
    <button class="close" aria-label="Close">${icon('close')}</button></div>${content}`;
  $('.close').onclick = () => dialog.close();
  if (!dialog.open) dialog.showModal();
  dialog.scrollTop = 0;
}
function ticket({q,picks,id}) {
  const {legs,total} = itinerary(q,picks);
  return `<section class="ticket"><small>${id?'Demo '+id+' · ':''}${passengers(q.count)} · ${q.cabin}</small>
    ${legs.map(f=>`<h3>${f.from} → ${f.to} · ${format(f.date)}</h3>
      <p>${f.airline} ${f.number} · ${f.depart} – ${f.arrive} IST</p>
      <small>${money(f.fare)} × ${q.count} = ${money(f.fare*q.count)}</small>`).join('')}
    <div class="row between"><b>Total ${money(total)}</b>
    ${id?`<button data-cancel="${id}">Cancel trip</button>`:''}</div></section>`;
}
function confirmTrip() {
  const id = 'SK'+Math.random().toString(36).slice(2,8).padEnd(6,'0').toUpperCase();
  trips.unshift({id,q:{...query},picks:[...picks]});
  const persisted = saveTrips(trips);
  $('#results').hidden = true;
  panel('Demo booking confirmed',ticket(trips[0])+
    '<p>'+(persisted?'Saved to My trips in this browser.':'Storage unavailable. Saved for this page session only.')+'</p>');
}
function showTrips(message='') {
  panel('My trips','<p>Demo itineraries on this device</p>'+message+
    (trips.map(ticket).join('') || '<p>No bookings yet. Search for a flight to get started.</p>'));
}
$('#trips').onclick = () => showTrips();
dialog.addEventListener('click',event=>{
  const id = event.target.dataset.cancel;
  if (!id) return;
  const index = trips.findIndex(t=>t.id===id);
  if (index<0) return;
  if (event.target.textContent!=='Confirm cancellation') {
    event.target.textContent = 'Confirm cancellation';
    return;
  }
  trips.splice(index,1);
  showTrips(saveTrips(trips)?'<p>Trip cancelled.</p>':'<p>Storage unavailable. Cancellation applies only to this session.</p>');
});
refresh();
