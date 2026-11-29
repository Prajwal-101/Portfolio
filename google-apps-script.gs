/**
 * Portfolio contact form backend (Google Apps Script) — 100% free.
 *
 * What it does for every form submission:
 *   1. Saves the message as a new row in the Google Sheet.
 *   2. Emails you (Gmail, free: ~100 emails/day on a personal account).
 *   3. OPTIONAL: pings your phone on Telegram (free).
 *
 * SETUP
 *   1. Open your Google Sheet -> Extensions -> Apps Script.
 *   2. Replace everything in Code.gs with this file. Save.
 *   3. In the sheet, row 1 headers:  Timestamp | Name | Email | Message
 *      (sheet tab must be named "Sheet1", or change SHEET_NAME below).
 *   4. Deploy -> Manage deployments -> (edit existing) -> Version: New version -> Deploy.
 *      (If no deployment exists: Deploy -> New deployment -> Web app,
 *       Execute as: Me, Who has access: Anyone. Then copy the /exec URL
 *       into scriptURL in script.js.)
 *   5. Approve the permissions Google asks for (Sheets + send email).
 *   6. Run `testNotify` once from the editor to confirm the email arrives.
 *
 * OPTIONAL TELEGRAM ALERTS
 *   a. In Telegram, message @BotFather -> /newbot -> copy the bot token.
 *   b. Send any message to your new bot, then open
 *      https://api.telegram.org/bot<TOKEN>/getUpdates  and copy "chat":{"id": ...}.
 *   c. In Apps Script: Project Settings (gear) -> Script properties -> add
 *        TELEGRAM_TOKEN = <token>
 *        TELEGRAM_CHAT_ID = <chat id>
 *      (Kept in Script properties so the token never appears in your code or GitHub.)
 */

const SHEET_NAME = 'Sheet1';
const NOTIFY_EMAIL = 'prajwalsuryavanshi0@gmail.com';

function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.tryLock(10000);

  try {
    const p = (e && e.parameter) || {};
    const name = clean(p.Name, 100);
    const email = clean(p.Email, 200);
    const message = clean(p.Message, 5000);

    // 1. Save to sheet
    const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_NAME);
    sheet.appendRow([new Date(), name, email, message]);

    // 2 & 3. Notify (a failed notification must not fail the submission)
    try { sendEmail(name, email, message); } catch (err) { console.error('Email failed', err); }
    try { sendTelegram(name, email, message); } catch (err) { console.error('Telegram failed', err); }

    return json({ result: 'success' });
  } catch (err) {
    return json({ result: 'error', error: String(err) });
  } finally {
    lock.releaseLock();
  }
}

function sendEmail(name, email, message) {
  const opts = {
    to: NOTIFY_EMAIL,
    subject: '📬 New portfolio message from ' + (name || 'someone'),
    body: 'Name: ' + name + '\nEmail: ' + email + '\n\nMessage:\n' + message +
          '\n\n— Sent from your portfolio contact form',
    name: 'Portfolio Contact Form'
  };
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) opts.replyTo = email; // hit "Reply" to answer them
  MailApp.sendEmail(opts);
}

function sendTelegram(name, email, message) {
  const props = PropertiesService.getScriptProperties();
  const token = props.getProperty('TELEGRAM_TOKEN');
  const chatId = props.getProperty('TELEGRAM_CHAT_ID');
  if (!token || !chatId) return; // Telegram not configured — skip silently

  UrlFetchApp.fetch('https://api.telegram.org/bot' + token + '/sendMessage', {
    method: 'post',
    contentType: 'application/json',
    payload: JSON.stringify({
      chat_id: chatId,
      text: '📬 New portfolio message\n\nName: ' + name + '\nEmail: ' + email + '\n\n' + message
    }),
    muteHttpExceptions: true
  });
}

function clean(value, max) {
  return String(value || '').trim().slice(0, max);
}

function json(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

/** Run this once from the editor to test notifications without the website. */
function testNotify() {
  sendEmail('Test User', NOTIFY_EMAIL, 'This is a test message from Apps Script.');
  sendTelegram('Test User', NOTIFY_EMAIL, 'This is a test message from Apps Script.');
}
