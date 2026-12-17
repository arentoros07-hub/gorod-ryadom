/**
 * Приём заявок с сайта «Город рядом» в Google Таблицу.
 * Вставьте этот код в Apps Script, привязанный к таблице (Расширения → Apps Script).
 */
const SHEET_NAME = 'Заявки';
// Таблица «Заявки — Город рядом» в Google аккаунте проекта
const SPREADSHEET_ID = '1XL_FaI0yig35s0p0FAYhzn7F9VDffssTb4Me9o2-Sx0';
// Необязательно: почта, на которую приходит уведомление о каждой заявке. Оставьте '' чтобы отключить.
const NOTIFY_EMAIL = '';
const HEADERS = ['Дата заявки', 'Заезд', 'Выезд', 'Гостей', 'Пакет', 'Промокод', 'Имя', 'Контакт', 'Комментарий', 'Согласие', 'Страница'];

function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(10000);
    const p = (e && e.parameter) || {};

    // Ловушка для ботов: скрытое поле должно быть пустым
    if (p.website) return json_({ ok: true });

    const name = clean_(p.name), contact = clean_(p.contact);
    if (!name || !contact || !p.from || !p.to) return json_({ ok: false, error: 'missing_fields' });

    const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    let sheet = ss.getSheetByName(SHEET_NAME) || ss.insertSheet(SHEET_NAME);
    if (sheet.getLastRow() === 0) {
      sheet.appendRow(HEADERS);
      sheet.getRange(1, 1, 1, HEADERS.length).setFontWeight('bold').setBackground('#f1e3cf');
      sheet.setFrozenRows(1);
    }

    const row = [
      new Date(),
      clean_(p.from), clean_(p.to), clean_(p.guests), clean_(p.package),
      clean_(p.promo), name, contact, clean_(p.comment),
      p.agree ? 'да' : 'нет', clean_(p.page)
    ];
    sheet.appendRow(row);

    if (NOTIFY_EMAIL) {
      MailApp.sendEmail(NOTIFY_EMAIL, 'Новая заявка — Город рядом',
        HEADERS.map((h, i) => h + ': ' + row[i]).join('\n'));
    }
    return json_({ ok: true });
  } catch (err) {
    return json_({ ok: false, error: String(err) });
  } finally {
    lock.releaseLock();
  }
}

function doGet() { return json_({ ok: true, service: 'gorod-ryadom-leads' }); }

// Защита от формул: значения, начинающиеся с = + - @, записываются как текст
function clean_(v) {
  v = String(v == null ? '' : v).trim().slice(0, 1000);
  return /^[=+\-@]/.test(v) ? "'" + v : v;
}
function json_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}
