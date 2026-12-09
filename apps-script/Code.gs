/** Приймає заявки з сайту «Оплачено»: рядок у Google Sheets + повідомлення в Telegram (бот → вам у приват).
 *  Токен бота НЕ пишіть у код: він у Script Properties (Project Settings → Script Properties → TG_TOKEN).
 *  chat_id підтягується автоматично, якщо ви раніше натиснули Start у боті. */
var SHEET_NAME = "Заявки";
var HEAD = ["Час","Ім'я","Контакт","Посилання","Заявок/міс","Чек програми","Нотатка","Сторінка"];
var MAX = 500;

function clean_(v){ v = String(v == null ? "" : v).slice(0, MAX); if (/^[=+\-@]/.test(v)) v = "'" + v; return v; }
function chatId_(t){
  var p = PropertiesService.getScriptProperties(), c = p.getProperty("TG_CHAT");
  if (c) return c;
  try {
    var u = JSON.parse(UrlFetchApp.fetch("https://api.telegram.org/bot" + t + "/getUpdates").getContentText()).result || [];
    for (var i = 0; i < u.length; i++) { if (u[i].message) { c = String(u[i].message.chat.id); p.setProperty("TG_CHAT", c); return c; } }
  } catch (e) {}
  return "";
}
function tg_(d){
  var t = PropertiesService.getScriptProperties().getProperty("TG_TOKEN");
  if (!t) return;
  var c = chatId_(t);
  if (!c) return;
  var text = "🟢 Нова заявка · Оплачено\n\nІм'я: " + d.name + "\nКонтакт: " + d.contact + (d.link ? "\nПосилання: " + d.link : "") +
    "\nЗаявок/міс: " + (d.leads || "—") + "\nЧек: " + (d.check || "—") + "\n" + (d.note || "");
  try { UrlFetchApp.fetch("https://api.telegram.org/bot" + t + "/sendMessage", { method: "post", muteHttpExceptions: true, payload: { chat_id: c, text: text.slice(0, 3500) } }); } catch (e) {}
}
/** Тест: запустіть вручну (▶ Run), щоб перевірити, що повідомлення доходить. */
function test(){ tg_({name:"Тест", contact:"@test", link:"", leads:"", check:"", note:"Перевірка бота"}); }

function doPost(e){
  var lock = LockService.getScriptLock();
  try{
    lock.waitLock(10000);
    var d = JSON.parse(e.postData.contents);
    if (!d.name || !d.contact) return out_({ok:false,error:"missing"});
    d = { name: clean_(d.name), contact: clean_(d.contact), link: clean_(d.link), leads: clean_(d.leads), check: clean_(d.check), note: clean_(d.note), page: clean_(d.page) };
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var sh = ss.getSheetByName(SHEET_NAME) || ss.insertSheet(SHEET_NAME);
    if (sh.getLastRow() === 0) sh.appendRow(HEAD);
    sh.appendRow([new Date(), d.name, d.contact, d.link, d.leads, d.check, d.note, d.page]);
    tg_(d);
    return out_({ok:true});
  }catch(err){ return out_({ok:false,error:"server"}); }
  finally{ try{ lock.releaseLock(); }catch(x){} }
}
function doGet(){ return out_({ok:true,service:"leads"}); }
function out_(o){ return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
