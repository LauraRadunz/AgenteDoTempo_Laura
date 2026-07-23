const WEEKDAYS = ['Domingo','Segunda-feira','Terça-feira','Quarta-feira','Quinta-feira','Sexta-feira','Sábado'];
const MONTHS = ['Janeiro','Fevereiro','Março','Abril','Maio','Junho','Julho','Agosto','Setembro','Outubro','Novembro','Dezembro'];

const pad = n => n.toString().padStart(2, '0');

/* ---------------- Relógio / painel superior ---------------- */
function updateClock(){
  const now = new Date();

  document.getElementById('weekdayName').textContent = WEEKDAYS[now.getDay()];

  document.getElementById('hh').textContent = pad(now.getHours());
  document.getElementById('mm').textContent = pad(now.getMinutes());
  document.getElementById('ss').textContent = pad(now.getSeconds());

  document.getElementById('chipDay').textContent = pad(now.getDate());
  document.getElementById('chipMonth').textContent = MONTHS[now.getMonth()].slice(0, 3);
  document.getElementById('chipYear').textContent = now.getFullYear();
}

/* ---------------- Datas especiais ---------------- */
function calcEaster(year){
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31);
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  return new Date(year, month - 1, day);
}

function addDays(date, days){
  const d = new Date(date);
  d.setDate(d.getDate() + days);
  return d;
}

function dateOnly(d){
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

function daysBetween(a, b){
  const MS = 24 * 60 * 60 * 1000;
  return Math.round((dateOnly(b) - dateOnly(a)) / MS);
}

function buildSpecialDates(){
  const today = new Date();
  const year = today.getFullYear();

  const fixedDefs = [
    { name: 'Confraternização Universal (Ano Novo)', m: 1, d: 1 },
    { name: 'Tiradentes', m: 4, d: 21 },
    { name: 'Dia do Trabalho', m: 5, d: 1 },
    { name: 'Independência do Brasil', m: 9, d: 7 },
    { name: 'Nossa Senhora Aparecida', m: 10, d: 12 },
    { name: 'Finados', m: 11, d: 2 },
    { name: 'Proclamação da República', m: 11, d: 15 },
    { name: 'Natal', m: 12, d: 25 },
  ];

  function nextOccurrence(m, d){
    let dt = new Date(year, m - 1, d);
    if (dateOnly(dt) < dateOnly(today)) dt = new Date(year + 1, m - 1, d);
    return dt;
  }

  const list = fixedDefs.map(f => ({ name: f.name, date: nextOccurrence(f.m, f.d) }));

  // datas móveis baseadas na Páscoa (calcula para o ano corrente e o seguinte, escolhe a próxima)
  [year, year + 1].forEach(y => {
    const easter = calcEaster(y);
    const movable = [
      { name: 'Carnaval', date: addDays(easter, -47) },
      { name: 'Sexta-feira Santa', date: addDays(easter, -2) },
      { name: 'Páscoa', date: easter },
      { name: 'Corpus Christi', date: addDays(easter, 60) },
    ];
    movable.forEach(mv => {
      if (dateOnly(mv.date) >= dateOnly(today)) {
        const already = list.find(l => l.name === mv.name);
        if (!already) list.push(mv);
      }
    });
  });

  list.sort((a, b) => a.date - b.date);
  return list;
}

function renderSpecialDates(){
  const list = buildSpecialDates();
  const container = document.getElementById('datesList');
  container.innerHTML = '';
  const today = new Date();

  list.forEach(item => {
    const dias = daysBetween(today, item.date);
    const row = document.createElement('div');
    row.className = 'date-row' + (dias === 0 ? ' today' : '');
    row.innerHTML = `
      <div>
        <div class="name">${item.name}</div>
        <div class="when">${WEEKDAYS[item.date.getDay()]}, ${pad(item.date.getDate())} de ${MONTHS[item.date.getMonth()]}</div>
      </div>
      <div class="count">
        ${dias === 0 ? 'é hoje!' : dias + (dias === 1 ? ' dia' : ' dias')}
        <small>${dias === 0 ? '🎉' : 'restantes'}</small>
      </div>`;
    container.appendChild(row);
  });
}

/* ---------------- Calculadora de idade ---------------- */
let birthDateTime = null;

function diffYMD(start, end){
  let y = end.getFullYear() - start.getFullYear();
  let m = end.getMonth() - start.getMonth();
  let d = end.getDate() - start.getDate();
  if (d < 0){
    m -= 1;
    const prevMonthLastDay = new Date(end.getFullYear(), end.getMonth(), 0).getDate();
    d += prevMonthLastDay;
  }
  if (m < 0){
    y -= 1;
    m += 12;
  }
  return { y, m, d };
}

function calculateAge(){
  const dateVal = document.getElementById('birthDate').value;
  if (!dateVal){
    document.getElementById('ageHint').textContent = 'Escolha uma data de nascimento válida.';
    return;
  }
  const timeVal = document.getElementById('birthTime').value || '00:00';
  const [hh, mi] = timeVal.split(':').map(Number);
  const [yy, mm, dd] = dateVal.split('-').map(Number);
  birthDateTime = new Date(yy, mm - 1, dd, hh, mi, 0);

  document.getElementById('ageHint').style.display = 'none';
  document.getElementById('ageResult').classList.add('show');
  document.getElementById('bdayHint').style.display = 'none';
  document.getElementById('bdayResult').classList.add('show');

  updateAgeAndBirthday();
}

function updateAgeAndBirthday(){
  if (!birthDateTime) return;
  const now = new Date();

  const { y, m, d } = diffYMD(birthDateTime, now);
  const diffMs = now - birthDateTime;
  const totalHours = Math.floor(diffMs / (1000 * 60 * 60));
  const totalMinutes = Math.floor(diffMs / (1000 * 60));

  // resto exato de horas após contar anos/meses/dias completos
  const cursor = new Date(birthDateTime);
  cursor.setFullYear(cursor.getFullYear() + y);
  cursor.setMonth(cursor.getMonth() + m);
  cursor.setDate(cursor.getDate() + d);
  const remainMs = Math.max(0, now - cursor);
  const remainHours = Math.floor(remainMs / (1000 * 60 * 60));

  document.getElementById('ageYears').textContent = y;
  document.getElementById('ageMonths').textContent = m;
  document.getElementById('ageDays').textContent = d;
  document.getElementById('ageHoursExtra').textContent = remainHours;

  document.getElementById('lifeLine').innerHTML =
    `Ao todo, isso são <b>${totalHours.toLocaleString('pt-BR')}</b> horas e ` +
    `<b>${totalMinutes.toLocaleString('pt-BR')}</b> minutos de vida.`;

  // próximo aniversário
  let next = new Date(now.getFullYear(), birthDateTime.getMonth(), birthDateTime.getDate());
  if (dateOnly(next) < dateOnly(now)) {
    next = new Date(now.getFullYear() + 1, birthDateTime.getMonth(), birthDateTime.getDate());
  }
  const isToday = dateOnly(next).getTime() === dateOnly(now).getTime();
  const daysLeft = daysBetween(now, next);
  const nextAgeYears = next.getFullYear() - birthDateTime.getFullYear();

  document.getElementById('bdayDaysLeft').textContent = isToday ? '🎂' : daysLeft;
  document.getElementById('bdayWeekdayTag').textContent =
    `${WEEKDAYS[next.getDay()]}, ${pad(next.getDate())} de ${MONTHS[next.getMonth()]}`;
  document.getElementById('bdayDetail').innerHTML = isToday
    ? `É hoje! Você completa <b>${nextAgeYears}</b> anos.`
    : `Você completará <b>${nextAgeYears}</b> anos.`;
}

/* ---------------- Contagem regressiva ---------------- */
let countdownTarget = null;
let countdownLabelText = '';

function setCountdown(){
  const dateVal = document.getElementById('targetDate').value;
  if (!dateVal){
    document.getElementById('countdownHint').textContent = 'Escolha uma data válida.';
    return;
  }
  const timeVal = document.getElementById('targetTime').value || '00:00';
  const [hh, mi] = timeVal.split(':').map(Number);
  const [yy, mm, dd] = dateVal.split('-').map(Number);
  countdownTarget = new Date(yy, mm - 1, dd, hh, mi, 0);
  countdownLabelText = `${WEEKDAYS[countdownTarget.getDay()]}, ${pad(countdownTarget.getDate())} de ${MONTHS[countdownTarget.getMonth()]} de ${countdownTarget.getFullYear()}`;

  document.getElementById('countdownHint').style.display = 'none';
  document.getElementById('countdownResult').classList.add('show');
  document.getElementById('countdownLabel').textContent = countdownLabelText;

  updateCountdown();
}

function updateCountdown(){
  if (!countdownTarget) return;
  const now = new Date();
  let diff = countdownTarget - now;
  const statusEl = document.getElementById('countdownStatus');

  if (diff <= 0){
    diff = Math.abs(diff);
    statusEl.textContent = 'essa data já passou — contando o tempo desde então';
    statusEl.classList.add('past');
  } else {
    statusEl.textContent = `contando até ${countdownLabelText}`;
    statusEl.classList.remove('past');
  }

  const totalSeconds = Math.floor(diff / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  document.getElementById('cdDays').textContent = days;
  document.getElementById('cdHours').textContent = pad(hours);
  document.getElementById('cdMinutes').textContent = pad(minutes);
  document.getElementById('cdSeconds').textContent = pad(seconds);
}

/* ---------------- Eventos ---------------- */
document.getElementById('calcAgeBtn').addEventListener('click', calculateAge);
document.getElementById('setCountdownBtn').addEventListener('click', setCountdown);

/* ---------------- Loop principal ---------------- */
function tick(){
  updateClock();
  updateAgeAndBirthday();
  updateCountdown();
}

updateClock();
renderSpecialDates();
setInterval(tick, 1000);
// re-renderiza datas especiais uma vez por minuto (é suficiente, pois muda por dia)
setInterval(renderSpecialDates, 60000);