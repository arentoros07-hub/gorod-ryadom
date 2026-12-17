// Контактная почта для заявок. Замените на реальный адрес.
const BOOKING_EMAIL = 'hello@gorodryadom.pl';
// Адрес веб-приложения Google Apps Script (оканчивается на /exec). Инструкция: google-sheets/SETUP.md.
// Если пусто, заявка откроется письмом в почтовой программе.
const SHEET_ENDPOINT = 'https://script.google.com/macros/s/AKfycbzt4Z0XlQx0IP_AQJ_usJHQkHTx7XT1SSGopT51izW8CAptwyZzyfQQq6Axopqxeu4C/exec';

const toggle = document.querySelector('.nav__toggle');
const list = document.querySelector('.nav__list');
toggle.addEventListener('click', () => {
  const open = list.classList.toggle('open');
  toggle.setAttribute('aria-expanded', open);
});
list.querySelectorAll('a').forEach(a => a.addEventListener('click', () => list.classList.remove('open')));

const form = document.getElementById('bookingForm');
const hint = document.getElementById('formHint');
const today = new Date().toISOString().slice(0, 10);
form.from.min = today; form.to.min = today;
form.from.addEventListener('change', () => { form.to.min = form.from.value || today; });

form.addEventListener('submit', e => {
  e.preventDefault();
  let ok = true;
  form.querySelectorAll('[required]').forEach(f => {
    const bad = f.type === 'checkbox' ? !f.checked : !f.value.trim();
    f.classList.toggle('invalid', bad);
    if (bad) ok = false;
  });
  if (form.from.value && form.to.value && form.to.value <= form.from.value) {
    form.to.classList.add('invalid'); ok = false;
    hint.textContent = 'Дата выезда должна быть позже даты заезда.'; return;
  }
  if (!ok) { hint.textContent = 'Заполните выделенные поля.'; return; }
  const d = new FormData(form);
  if (SHEET_ENDPOINT) { sendToSheet(d); return; }
  sendByMail(d);
});

function sendByMail(d) {
  const body = [
    'Заезд: ' + d.get('from'), 'Выезд: ' + d.get('to'),
    'Гостей: ' + d.get('guests'), 'Пакет: ' + d.get('package'),
    'Промокод: ' + (d.get('promo') || '—'), 'Имя: ' + d.get('name'), 'Контакт: ' + d.get('contact'),
    'Комментарий: ' + (d.get('comment') || '—')
  ].join('\n');
  location.href = 'mailto:' + BOOKING_EMAIL + '?subject=' + encodeURIComponent('Заявка на проживание — Город рядом') + '&body=' + encodeURIComponent(body);
  hint.textContent = 'Открываем письмо в вашей почтовой программе.';
}

async function sendToSheet(d) {
  const btn = form.querySelector('button[type="submit"]');
  btn.disabled = true; btn.textContent = 'Отправляем…';
  hint.textContent = '';
  d.set('agree', form.agree.checked ? 'yes' : '');
  d.set('page', location.href);
  try {
    // text/plain-подобный запрос без предварительной проверки CORS; ответ читаем из JSON
    const res = await fetch(SHEET_ENDPOINT, { method: 'POST', body: new URLSearchParams(d) });
    const data = await res.json();
    if (!data.ok) throw new Error(data.error || 'error');
    form.reset();
    form.promo.value = 'ПЕРВЫЙ';
    hint.textContent = 'Спасибо, заявка отправлена. Мы свяжемся с вами в ближайшее время.';
    hint.classList.add('form__hint--ok');
  } catch (err) {
    hint.classList.remove('form__hint--ok');
    hint.textContent = 'Не удалось отправить заявку. Попробуйте ещё раз или напишите на ' + BOOKING_EMAIL + '.';
  } finally {
    btn.disabled = false; btn.textContent = 'Отправить заявку';
  }
}
