// Sends GamingWeb's emails from the Google account this script belongs to.
// It runs at Google, not here. The README says how to set it up ("Forgot password").
function doPost(e) {
  try {
    const { to, subject, text } = JSON.parse(e.postData.contents);
    MailApp.sendEmail({ to, subject, body: text, name: 'GamingWeb' });
    return ContentService.createTextOutput('sent');
  } catch (error) {
    return ContentService.createTextOutput(String(error));
  }
}
