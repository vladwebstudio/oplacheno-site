/** Приймає POST з форми й дописує рядок у Google Sheets.
 * Налаштування: Розширення → Apps Script у таблиці з листом "Заявки". Деплой як Web app (Execute as: Me, Access: Anyone). */
var SHEET_NAME = "Заявки";
var HEAD = ["Час","Ім'я","Контакт","Посилання","Заявок/міс","Чек програми","Нотатка","Сторінка"];
var MAX = 500; // макс. довжина поля

function clean_(v){ v = String(v == null ? "" : v).slice(0, MAX); if (/^[=+\-@]/.test(v)) v = "'" + v; return v; } // захист від формул

function doPost(e){
  try{
    var lock = LockService.getScriptLock(); lock.waitLock(10000);
    var d = JSON.parse(e.postData.contents);
    if (!d.name || !d.contact) return out_({ok:false,error:"missing"});
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var sh = ss.getSheetByName(SHEET_NAME) || ss.insertSheet(SHEET_NAME);
    if (sh.getLastRow() === 0) sh.appendRow(HEAD);
    sh.appendRow([new Date(), clean_(d.name), clean_(d.contact), clean_(d.link), clean_(d.leads), clean_(d.check), clean_(d.note), clean_(d.page)]);
    lock.releaseLock();
    return out_({ok:true});
  }catch(err){ return out_({ok:false,error:"server"}); }
}
function doGet(){ return out_({ok:true,service:"leads"}); }
function out_(o){ return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
