/**
 * DARZZY Platform - Automated Weekly Master Backup & Google Drive Cloud Vault
 * 
 * Exports complete database snapshot across all registered businesses and uploads
 * directly to Google Drive or local backup storage.
 */

import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

dotenv.config();

const SUPABASE_URL = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || 'https://njobsromywbjykahutya.supabase.co';
const SUPABASE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.VITE_SUPABASE_ANON_KEY || 'sb_publishable_-RKr0wjh1-LjbiyY2EPb-A_hif4jFlM';
const GOOGLE_DRIVE_FOLDER_ID = process.env.GOOGLE_DRIVE_FOLDER_ID || '';
const GOOGLE_SERVICE_ACCOUNT_JSON = process.env.GOOGLE_SERVICE_ACCOUNT_JSON || '';

const supabase = createClient(SUPABASE_URL, SUPABASE_KEY, {
  auth: {
    persistSession: false,
    autoRefreshToken: false,
    detectSessionInUrl: false
  }
});

const TABLES = [
  'businesses',
  'tailor_profiles',
  'business_applications',
  'customers',
  'measurements',
  'orders',
  'payments',
  'staff_members',
  'order_staff_assignments',
  'staff_payments',
  'inventory_items',
  'inventory_categories',
  'inventory_units',
  'inventory_branches',
  'inventory_logs',
  'pos_sales',
  'workshop_expenses',
  'subscriptions',
  'subscription_payments',
  'subscription_billing_periods',
  'platform_settings'
];

async function fetchTableData(tableName) {
  try {
    const { data, error } = await supabase.from(tableName).select('*').limit(50000);
    if (error) {
      console.warn(`[WARN] Could not fetch table ${tableName}: ${error.message}`);
      return [];
    }
    return data || [];
  } catch (err) {
    console.warn(`[WARN] Exception querying ${tableName}:`, err.message);
    return [];
  }
}

/**
 * Generate Google OAuth2 Token from Service Account JSON
 */
async function getGoogleAuthToken(serviceAccountKey) {
  try {
    const key = typeof serviceAccountKey === 'string' ? JSON.parse(serviceAccountKey) : serviceAccountKey;
    const now = Math.floor(Date.now() / 1000);
    
    // JWT Header & Payload
    const header = { alg: 'RS256', typ: 'JWT' };
    const payload = {
      iss: key.client_email,
      scope: 'https://www.googleapis.com/auth/drive.file',
      aud: 'https://oauth2.googleapis.com/token',
      exp: now + 3600,
      iat: now
    };

    const b64 = (obj) => Buffer.from(JSON.stringify(obj)).toString('base64url');
    const encodedHeader = b64(header);
    const encodedPayload = b64(payload);
    const signInput = `${encodedHeader}.${encodedPayload}`;

    let privateKey = key.private_key || '';
    if (typeof privateKey === 'string') {
      privateKey = privateKey.replace(/\\n/g, '\n');
    }

    const signer = crypto.createSign('RSA-SHA256');
    signer.update(signInput);
    const signature = signer.sign(privateKey, 'base64url');
    const jwt = `${signInput}.${signature}`;

    const res = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
        assertion: jwt
      })
    });

    const tokenData = await res.json();
    if (!tokenData.access_token) {
      throw new Error(`Google Auth Failed: ${JSON.stringify(tokenData)}`);
    }
    return tokenData.access_token;
  } catch (err) {
    console.error('[ERROR] Google Service Account Authentication Error:', err.message);
    return null;
  }
}

/**
 * Upload backup file directly to Google Drive via REST API multipart upload
 */
async function uploadToGoogleDrive(filePath, fileName, accessToken, folderId) {
  try {
    console.log(`[DRIVE] Uploading ${fileName} to Google Drive...`);
    const fileContent = fs.readFileSync(filePath);
    const boundary = '-------DARZZY_BACKUP_BOUNDARY';
    
    const metadata = {
      name: fileName,
      mimeType: 'application/json',
    };
    if (folderId) {
      metadata.parents = [folderId];
    }

    const multipartRequestBody =
      `--${boundary}\r\n` +
      `Content-Type: application/json; charset=UTF-8\r\n\r\n` +
      `${JSON.stringify(metadata)}\r\n` +
      `--${boundary}\r\n` +
      `Content-Type: application/json\r\n\r\n` +
      `${fileContent}\r\n` +
      `--${boundary}--`;

    const response = await fetch('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&supportsAllDrives=true', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': `multipart/related; boundary=${boundary}`
      },
      body: multipartRequestBody
    });

    const result = await response.json();
    if (result.id) {
      console.log(`[SUCCESS] File uploaded to Google Drive! File ID: ${result.id}`);
      return result;
    } else {
      console.error('[ERROR] Google Drive Upload Failed:', JSON.stringify(result));
      return null;
    }
  } catch (err) {
    console.error('[ERROR] Google Drive upload exception:', err.message);
    return null;
  }
}

async function runMasterBackup() {
  console.log('====================================================');
  console.log('  DARZZY PLATFORM - AUTOMATED MASTER BACKUP ENGINE   ');
  console.log('====================================================');
  const startTime = Date.now();
  const dateStr = new Date().toISOString().slice(0, 10);
  const timeStr = new Date().toISOString().replace(/[:.]/g, '-');
  const fileName = `darzzy-master-backup-${dateStr}-${timeStr}.json`;

  const backupDir = path.join(process.cwd(), 'backups');
  if (!fs.existsSync(backupDir)) {
    fs.mkdirSync(backupDir, { recursive: true });
  }
  const targetFilePath = path.join(backupDir, fileName);

  console.log(`[1/3] Extracting data from Supabase across ${TABLES.length} tables...`);
  const exportData = {};
  for (const table of TABLES) {
    process.stdout.write(`  -> Fetching table: ${table}... `);
    const rows = await fetchTableData(table);
    exportData[table] = rows;
    console.log(`[OK] (${rows.length} records)`);
  }

  const totalRecords = Object.values(exportData).reduce((sum, rows) => sum + (Array.isArray(rows) ? rows.length : 0), 0);
  const payload = {
    header: {
      signature: 'DARZZY_SECURE_VAULT',
      version: '2.0',
      createdAt: new Date().toISOString(),
      scope: 'UNIVERSAL_PLATFORM_MASTER'
    },
    metadata: {
      totalTables: TABLES.length,
      totalRecords,
      businessesCount: (exportData.businesses || []).length,
      customersCount: (exportData.customers || []).length,
      ordersCount: (exportData.orders || []).length,
      paymentsCount: (exportData.payments || []).length,
      staffCount: (exportData.staff_members || []).length,
      inventoryCount: (exportData.inventory_items || []).length,
      exportedAt: new Date().toISOString()
    },
    data: exportData
  };

  const jsonString = JSON.stringify(payload, null, 2);
  fs.writeFileSync(targetFilePath, jsonString, 'utf8');
  const fileSizeKB = (fs.statSync(targetFilePath).size / 1024).toFixed(2);
  console.log(`[2/3] Local Master Backup Created: ${targetFilePath} (${fileSizeKB} KB, ${totalRecords} total records)`);

async function uploadViaWebhook(webhookUrl, fileName, contentString) {
  try {
    console.log(`[DRIVE] Uploading ${fileName} to personal Google Drive via Webhook...`);
    const res = await fetch(webhookUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ fileName, content: contentString })
    });
    const result = await res.json();
    if (result.status === 'success' || result.fileId) {
      console.log(`[SUCCESS] File uploaded to your Google Drive! File ID: ${result.fileId || 'OK'}`);
      return true;
    } else {
      console.error('[ERROR] Webhook upload response:', JSON.stringify(result));
      return false;
    }
  } catch (err) {
    console.error('[ERROR] Webhook upload exception:', err.message);
    return false;
  }
}

  // Google Drive Upload Stage
  console.log(`[3/3] Checking Google Drive Cloud Sync Configuration...`);
  const GOOGLE_DRIVE_WEBHOOK_URL = process.env.GOOGLE_DRIVE_WEBHOOK_URL || '';
  if (GOOGLE_DRIVE_WEBHOOK_URL) {
    console.log(`  -> Found Google Drive Webhook. Uploading...`);
    await uploadViaWebhook(GOOGLE_DRIVE_WEBHOOK_URL, fileName, jsonString);
  } else if (GOOGLE_SERVICE_ACCOUNT_JSON) {
    console.log(`  -> Found Google Service Account Credentials. Authenticating...`);
    const token = await getGoogleAuthToken(GOOGLE_SERVICE_ACCOUNT_JSON);
    if (token) {
      await uploadToGoogleDrive(targetFilePath, fileName, token, GOOGLE_DRIVE_FOLDER_ID);
    }
  } else {
    console.log(`  -> [INFO] Google Drive credentials not provided.`);
    console.log(`  -> Master backup is safely stored in local './backups/' directory.`);
  }

  const durationSec = ((Date.now() - startTime) / 1000).toFixed(2);
  console.log('====================================================');
  console.log(`  MASTER BACKUP COMPLETED IN ${durationSec}s `);
  console.log('====================================================');
}

runMasterBackup().catch(err => {
  console.error('[FATAL ERROR] Backup execution failed:', err);
  process.exit(1);
});
