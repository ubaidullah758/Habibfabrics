/**
 * Google Apps Script — Client Google Drive Auto-Backup Receiver
 * ==============================================================
 * Deploy this inside EACH CLIENT'S own Google Drive (takes ~2 mins):
 *   1. Open https://script.google.com while signed into the client's Gmail
 *   2. Create a "New Project" and paste this entire file
 *   3. Update FOLDER_NAME and SECRET_TOKEN below
 *   4. Click Deploy -> New deployment -> Web app
 *      - Execute as: Me
 *      - Who has access: Anyone
 *   5. Copy the Web App URL and add it as GitHub secret: GOOGLE_DRIVE_WEBHOOK_URL
 *      (and SECRET_TOKEN as GOOGLE_DRIVE_WEBHOOK_TOKEN)
 */

var FOLDER_NAME = 'Habib Fabrics Backups'; // Change per client
var SECRET_TOKEN = '';                      // Optional: set a strong random string
var DEFAULT_KEEP_COUNT = 12;                // Keep newest 12 weekly backups (~3 months)

function getOrCreateFolder(name) {
  var folders = DriveApp.getFoldersByName(name);
  if (folders.hasNext()) {
    return folders.next();
  }
  return DriveApp.createFolder(name);
}

function pruneOldFiles(folder, prefix, keepCount) {
  if (!prefix || !keepCount || keepCount < 1) return 0;
  var files = folder.getFiles();
  var matched = [];

  while (files.hasNext()) {
    var f = files.next();
    if (f.getName().indexOf(prefix + '-backup-') === 0) {
      matched.push({ file: f, created: f.getDateCreated().getTime() });
    }
  }

  matched.sort(function (a, b) {
    return b.created - a.created;
  });

  var pruned = 0;
  for (var i = keepCount; i < matched.length; i++) {
    matched[i].file.setTrashed(true);
    pruned++;
  }
  return pruned;
}

function jsonResponse(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function doPost(e) {
  try {
    var body = JSON.parse(e.postData.contents);

    if (SECRET_TOKEN && body.token !== SECRET_TOKEN) {
      return jsonResponse({ status: 'error', message: 'Unauthorized token' });
    }

    var fileName = body.fileName || ('shop-backup-' + new Date().toISOString().slice(0, 10) + '.json');
    var content = body.content;
    if (!content) {
      return jsonResponse({ status: 'error', message: 'Missing backup content' });
    }

    var folder = getOrCreateFolder(FOLDER_NAME);
    var file = folder.createFile(fileName, content, MimeType.PLAIN_TEXT);

    var keepCount = Number(body.keepCount) || DEFAULT_KEEP_COUNT;
    var pruned = pruneOldFiles(folder, body.prefix || '', keepCount);

    return jsonResponse({
      status: 'success',
      fileId: file.getId(),
      fileName: file.getName(),
      folder: FOLDER_NAME,
      pruned: pruned
    });
  } catch (err) {
    return jsonResponse({ status: 'error', message: String(err) });
  }
}

function doGet() {
  return jsonResponse({
    status: 'ok',
    service: 'Weekly Google Drive Backup Webhook',
    folder: FOLDER_NAME
  });
}
