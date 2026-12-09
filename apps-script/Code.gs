/** Приймає заявки з сайту «Оплачено»: пише рядок у Google Sheets і надсилає повідомлення в Telegram (бот → вам у приват).
 *  Налаштування див. DEPLOY.md, крок 1. Токен бота НЕ пишіть у код: він зберігається у Script Properties (функція setup). */
var SHEET_NAME = "Заявки";
var HEAD = ["Час","Ім'я","Контакт","Посилання","Заявок/міс","Чек програми","Нотатка","Сторінка"];
var MAX = 500;

/** ЗАПУСТІТЬ ОДИН РАЗ: впишіть токен від @BotFather і ваш chat_id, натисніть ▶ Run на setup. Потім видаліть значення з коду. */
function setup(){
  PropertiesService.getScriptProperties().setProperties({ TG_TOKEN: "ВСТАВТЕ_ТОКЕН", TG_CHAT: "ВСТАВТЕ_CHAT_ID" });
}
/** Допомога: напишіть боту /start у Telegram, потім запустіть цю функцію й гляньте Execution log: там буде ваш chat_id. */
function findChatId(){
  var t = PropertiesService.getScriptProperties().getProperty("TG_TOKEN");
  var r = UrlFetchApp.fetch("https://api.telegram.org/bot" + t + "/getUpdates");
  Logger.log(r.getContentText());
}

function clean_(v){ v = String(v == null ? "" : v).slice(0, MAX); if (/^[=+\-@]/.test(v)) v = "'" + v; return v; }
function tg_(d){
  var p = PropertiesService.getScriptProperties(), t = p.getProperty("TG_TOKEN"), c = p.getProperty("TG_CHAT");
  if (!t || !c) return;
  var text = "🟢 Нова заявка · Оплачено\n\nІм'я: " + d.name + "\nКонтакт: " + d.contact + (d.link ? "\nПосилання: " + d.link : "") +
    "\nЗаявок/міс: " + (d.leads || "—") + "\nЧек: " + (d.check || "—") + "\n" + (d.note || "");
  try { UrlFetchApp.fetch("https://api.telegram.org/bot" + t + "/sendMessage", { method: "post", muteHttpExceptions: true, payload: { chat_id: c, text: text.slice(0, 3500) } }); } catch (e) {}
}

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
