/* Browser-based Google Identity Services + Google Drive v3 + Google Sheets v4 API helper */

let gsiScriptPromise = null;

export const loadGoogleIdentityScript = () => {
  if (typeof window === 'undefined') return Promise.reject(new Error('Browser required'));
  if (window.google?.accounts?.oauth2) return Promise.resolve();
  if (gsiScriptPromise) return gsiScriptPromise;

  gsiScriptPromise = new Promise((resolve, reject) => {
    const existing = document.querySelector('script[src="https://accounts.google.com/gsi/client"]');
    if (existing) {
      existing.addEventListener('load', () => resolve());
      existing.addEventListener('error', () => reject(new Error('Failed to load Google Identity Services')));
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.defer = true;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error('Failed to load Google Identity Services script'));
    document.head.appendChild(script);
  });

  return gsiScriptPromise;
};

export const extractGoogleId = (urlOrId = '') => {
  const trimmed = String(urlOrId).trim();
  if (!trimmed) return '';
  const sheetMatch = trimmed.match(/\/spreadsheets\/d\/([a-zA-Z0-9_-]+)/);
  if (sheetMatch) return sheetMatch[1];
  const folderMatch = trimmed.match(/\/folders\/([a-zA-Z0-9_-]+)/);
  if (folderMatch) return folderMatch[1];
  const fileMatch = trimmed.match(/\/file\/d\/([a-zA-Z0-9_-]+)/);
  if (fileMatch) return fileMatch[1];
  const queryIdMatch = trimmed.match(/[?&]id=([a-zA-Z0-9_-]+)/);
  if (queryIdMatch) return queryIdMatch[1];
  if (/^https?:\/\//i.test(trimmed)) return '';
  return trimmed;
};

/* Bangladesh Standard Time (UTC+06:00, fixed offset without DST) helpers */
const BD_OFFSET_MS = 6 * 60 * 60 * 1000;
const pad2Bd = (n) => String(n).padStart(2, '0');

export const parseBdScheduleMs = (val) => {
  if (!val) return NaN;
  if (typeof val === 'number') return Number.isFinite(val) ? val : NaN;
  if (val instanceof Date) return Number.isFinite(val.getTime()) ? val.getTime() : NaN;
  const raw = String(val).trim();
  if (!raw) return NaN;
  /* Match "2026-12-08 11:30 AM (+06:00)" or "2026-12-08 11:30 AM" */
  const amPmMatch = raw.match(
    /^(\d{4})-(\d{2})-(\d{2})[T\s]+(\d{1,2}):(\d{2})(?::(\d{2}))?\s*(AM|PM)\b/i
  );
  if (amPmMatch) {
    const [, y, m, d, hhStr, mmStr, ssStr, mer] = amPmMatch;
    let h24 = Number(hhStr) % 12;
    if (String(mer).toUpperCase() === 'PM') h24 += 12;
    return Date.UTC(Number(y), Number(m) - 1, Number(d), h24, Number(mmStr), Number(ssStr || 0)) - BD_OFFSET_MS;
  }
  /* Match "2026-12-08T11:30" (no timezone offset) -> interpret as Bangladesh Time (+06:00) */
  const noTzMatch = raw.match(/^(\d{4})-(\d{2})-(\d{2})[T\s](\d{1,2}):(\d{2})(?::(\d{2}))?$/);
  if (noTzMatch) {
    const [, y, m, d, hhStr, mmStr, ssStr] = noTzMatch;
    return Date.UTC(Number(y), Number(m) - 1, Number(d), Number(hhStr), Number(mmStr), Number(ssStr || 0)) - BD_OFFSET_MS;
  }
  const direct = new Date(raw).getTime();
  return Number.isFinite(direct) ? direct : NaN;
};

export const toBdPickerValue = (input) => {
  const parsed = input !== undefined && input !== null ? parseBdScheduleMs(input) : NaN;
  const baseMs = Number.isFinite(parsed) ? parsed : (Date.now() + 3600 * 1000);
  const bd = new Date(baseMs + BD_OFFSET_MS);
  return `${bd.getUTCFullYear()}-${pad2Bd(bd.getUTCMonth() + 1)}-${pad2Bd(bd.getUTCDate())}T${pad2Bd(bd.getUTCHours())}:${pad2Bd(bd.getUTCMinutes())}`;
};

export const formatBdSheetDateTime = (input) => {
  const ms = parseBdScheduleMs(input);
  if (!Number.isFinite(ms)) return '';
  const bd = new Date(ms + BD_OFFSET_MS);
  const h24 = bd.getUTCHours();
  const mer = h24 >= 12 ? 'PM' : 'AM';
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${bd.getUTCFullYear()}-${pad2Bd(bd.getUTCMonth() + 1)}-${pad2Bd(bd.getUTCDate())} ${pad2Bd(h12)}:${pad2Bd(bd.getUTCMinutes())} ${mer} (+06:00)`;
};

export const formatBdUiDisplay = (input) => {
  const ms = parseBdScheduleMs(input);
  if (!Number.isFinite(ms)) return String(input || '');
  const bd = new Date(ms + BD_OFFSET_MS);
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const h24 = bd.getUTCHours();
  const mer = h24 >= 12 ? 'PM' : 'AM';
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${months[bd.getUTCMonth()]} ${bd.getUTCDate()}, ${bd.getUTCFullYear()} • ${pad2Bd(h12)}:${pad2Bd(bd.getUTCMinutes())} ${mer} (BD)`;
};

export const getSavedGoogleSession = (userId = 'default') => {
  try {
    const raw = localStorage.getItem(`saas_google_session_${userId}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed?.accessToken) return null;
    if (parsed.expiresAt && Date.now() > parsed.expiresAt - 60000) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
};

export const saveGoogleSession = (userId = 'default', session) => {
  try {
    if (!session) {
      localStorage.removeItem(`saas_google_session_${userId}`);
      return;
    }
    localStorage.setItem(`saas_google_session_${userId}`, JSON.stringify(session));
  } catch {
    /* ignore storage error */
  }
};

export const connectGoogleDriveAndSheets = async (clientId, userId = 'default') => {
  if (!clientId || !clientId.trim()) {
    throw new Error('Google OAuth Client ID is not configured. Please ask Super Admin to add it in Master APIs & Gateway.');
  }

  await loadGoogleIdentityScript();

  return new Promise((resolve, reject) => {
    try {
      const tokenClient = window.google.accounts.oauth2.initTokenClient({
        client_id: clientId.trim(),
        scope: [
          'https://www.googleapis.com/auth/drive.file',
          'https://www.googleapis.com/auth/drive.readonly',
          'https://www.googleapis.com/auth/spreadsheets',
          'https://www.googleapis.com/auth/userinfo.email'
        ].join(' '),
        callback: async (tokenResponse) => {
          if (tokenResponse.error) {
            reject(new Error(tokenResponse.error_description || tokenResponse.error));
            return;
          }
          const accessToken = tokenResponse.access_token;
          const expiresIn = Number(tokenResponse.expires_in) || 3500;
          let email = '';
          try {
            const profileRes = await fetch('https://www.googleapis.com/oauth2/v2/userinfo', {
              headers: { Authorization: `Bearer ${accessToken}` }
            });
            if (profileRes.ok) {
              const profile = await profileRes.json();
              email = profile.email || '';
            }
          } catch {
            /* ignore profile lookup failure */
          }

          const sessionObj = {
            accessToken,
            email,
            expiresAt: Date.now() + expiresIn * 1000
          };
          saveGoogleSession(userId, sessionObj);
          resolve(sessionObj);
        }
      });

      tokenClient.requestAccessToken({ prompt: 'consent' });
    } catch (err) {
      reject(err);
    }
  });
};

export const listUserSpreadsheets = async (accessToken) => {
  const q = encodeURIComponent("mimeType='application/vnd.google-apps.spreadsheet' and trashed=false");
  const fields = encodeURIComponent('files(id,name,webViewLink,modifiedTime)');
  const res = await fetch(
    `https://www.googleapis.com/drive/v3/files?q=${q}&fields=${fields}&orderBy=modifiedTime desc&pageSize=50`,
    { headers: { Authorization: `Bearer ${accessToken}` } }
  );
  if (!res.ok) {
    const errBody = await res.json().catch(() => ({}));
    throw new Error(errBody?.error?.message || 'Failed to fetch spreadsheets from Google Drive');
  }
  const data = await res.json();
  return data.files || [];
};

export const listUserDriveFolders = async (accessToken) => {
  const q = encodeURIComponent("mimeType='application/vnd.google-apps.folder' and trashed=false");
  const fields = encodeURIComponent('files(id,name,webViewLink,modifiedTime,parents)');
  const res = await fetch(
    `https://www.googleapis.com/drive/v3/files?q=${q}&fields=${fields}&orderBy=modifiedTime desc&pageSize=100`,
    { headers: { Authorization: `Bearer ${accessToken}` } }
  );
  if (!res.ok) {
    const errBody = await res.json().catch(() => ({}));
    throw new Error(errBody?.error?.message || 'Failed to fetch folders from Google Drive');
  }
  const data = await res.json();
  return data.files || [];
};

export const shareDriveFileWithEmail = async (accessToken, fileId, targetEmail, role = 'writer') => {
  const cleanId = extractGoogleId(fileId);
  const cleanEmail = String(targetEmail || '').trim();
  if (!accessToken || !cleanId || !cleanEmail) {
    return { shared: false, fileId: cleanId, reason: 'Missing token, file ID, or target Gmail' };
  }

  try {
    const res = await fetch(
      `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(cleanId)}/permissions?sendNotificationEmail=false&supportsAllDrives=true`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          role,
          type: 'user',
          emailAddress: cleanEmail
        })
      }
    );

    if (res.ok) {
      const data = await res.json().catch(() => ({}));
      return { shared: true, fileId: cleanId, email: cleanEmail, permissionId: data.id || null };
    }

    const errBody = await res.json().catch(() => ({}));
    const msg = errBody?.error?.message || `HTTP ${res.status}`;
    return {
      shared: false,
      fileId: cleanId,
      email: cleanEmail,
      needsManualShare: res.status === 403 || res.status === 404,
      reason: msg
    };
  } catch (err) {
    return {
      shared: false,
      fileId: cleanId,
      email: cleanEmail,
      needsManualShare: true,
      reason: err.message || 'Network error while sharing file'
    };
  }
};

export const shareDriveFilesBatch = async (accessToken, fileIds = [], targetEmail) => {
  const uniqueIds = [...new Set(fileIds.map(extractGoogleId).filter(Boolean))];
  if (!accessToken || !targetEmail || uniqueIds.length === 0) {
    return { results: [], allShared: false, sharedCount: 0, manualIds: uniqueIds };
  }

  const results = await Promise.all(
    uniqueIds.map((id) => shareDriveFileWithEmail(accessToken, id, targetEmail, 'writer'))
  );
  const sharedCount = results.filter(r => r.shared).length;
  const manualIds = results.filter(r => !r.shared).map(r => r.fileId);
  return {
    results,
    allShared: manualIds.length === 0 && sharedCount > 0,
    sharedCount,
    manualIds
  };
};

export const createChatbotSpreadsheet = async (accessToken, businessName = 'Business', shareWithEmail = '') => {
  const title = `${businessName} - SKzBOT Catalog & Orders`;
  const createRes = await fetch('https://sheets.googleapis.com/v4/spreadsheets', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      properties: { title },
      sheets: [
        { properties: { title: 'Products', index: 0 } },
        { properties: { title: 'FAQ', index: 1 } },
        { properties: { title: 'Orders', index: 2 } }
      ]
    })
  });

  if (!createRes.ok) {
    const errBody = await createRes.json().catch(() => ({}));
    throw new Error(errBody?.error?.message || 'Could not create Google Sheet');
  }

  const created = await createRes.json();
  const spreadsheetId = created.spreadsheetId;

  /* Populate Row 1 headers and sample rows for Products, FAQ, and Orders */
  await fetch(`https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values:batchUpdate`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      valueInputOption: 'USER_ENTERED',
      data: [
        {
          range: 'Products!A1:F2',
          values: [
            ['Product_Name', 'Category', 'Price_BDT', 'Stock', 'Description', 'Delivery_Time'],
            ['Starter Package', 'Service', '15000', 'Available', 'Complete business setup and automation package', '3-5 Days']
          ]
        },
        {
          range: 'FAQ!A1:C2',
          values: [
            ['Question', 'Answer', 'Keywords'],
            ['What are your payment methods?', 'We accept bKash, Nagad, Rocket, and Bank Transfer.', 'payment, bkash, nagad']
          ]
        },
        {
          range: 'Orders!A1:K1',
          values: [[
            'Order_ID', 'Timestamp', 'Customer_Name', 'Sender_ID', 'Phone_Number',
            'Email', 'Selected_Package', 'Selected_Addons', 'Total_Amount_BDT',
            'Order_Status', 'Customer_Requirements'
          ]]
        }
      ]
    })
  });

  let shareStatus = { shared: false };
  if (shareWithEmail && shareWithEmail.trim()) {
    shareStatus = await shareDriveFileWithEmail(accessToken, spreadsheetId, shareWithEmail.trim(), 'writer');
  }

  return {
    id: spreadsheetId,
    name: title,
    webViewLink: created.spreadsheetUrl || `https://docs.google.com/spreadsheets/d/${spreadsheetId}/edit`,
    sharedWithN8n: shareStatus.shared,
    shareEmail: shareWithEmail.trim() || ''
  };
};

export const createAutoPostSpreadsheet = async (accessToken, title = 'SKzBOT Social Content Queue', shareWithEmail = '') => {
  const createRes = await fetch('https://sheets.googleapis.com/v4/spreadsheets', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      properties: { title },
      sheets: [{ properties: { title: 'Content', index: 0 } }]
    })
  });

  if (!createRes.ok) {
    const errBody = await createRes.json().catch(() => ({}));
    throw new Error(errBody?.error?.message || 'Could not create Auto-Post Content Sheet');
  }

  const created = await createRes.json();
  const spreadsheetId = created.spreadsheetId;

  await fetch(`https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/Content!A1:F1?valueInputOption=USER_ENTERED`, {
    method: 'PUT',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      values: [['Title', 'Caption', 'Media_URL', 'Platforms', 'Scheduled_At', 'Status']]
    })
  });

  let shareStatus = { shared: false };
  if (shareWithEmail && shareWithEmail.trim()) {
    shareStatus = await shareDriveFileWithEmail(accessToken, spreadsheetId, shareWithEmail.trim(), 'writer');
  }

  return {
    id: spreadsheetId,
    name: title,
    webViewLink: created.spreadsheetUrl || `https://docs.google.com/spreadsheets/d/${spreadsheetId}/edit`,
    sharedWithN8n: shareStatus.shared,
    shareEmail: shareWithEmail.trim() || ''
  };
};

export const createDriveFolder = async (accessToken, name = 'SKzBOT Media', shareWithEmail = '', parentId = '') => {
  const bodyPayload = {
    name,
    mimeType: 'application/vnd.google-apps.folder'
  };
  if (parentId && String(parentId).trim()) {
    bodyPayload.parents = [String(parentId).trim()];
  }
  const res = await fetch('https://www.googleapis.com/drive/v3/files?fields=id,name,webViewLink,parents', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(bodyPayload)
  });
  if (!res.ok) {
    const errBody = await res.json().catch(() => ({}));
    throw new Error(errBody?.error?.message || 'Could not create Google Drive folder');
  }
  const folderData = await res.json();
  let shareStatus = { shared: false };
  if (shareWithEmail && shareWithEmail.trim() && folderData?.id) {
    shareStatus = await shareDriveFileWithEmail(accessToken, folderData.id, shareWithEmail.trim(), 'writer');
  }
  return {
    ...folderData,
    sharedWithN8n: shareStatus.shared,
    shareEmail: shareWithEmail.trim() || ''
  };
};

/* Ensure parent "SKzBOT Social Photos" contains "Upcoming Post" and "Posted Content" subfolders */
export const ensureAutoReplyDriveHierarchy = async (accessToken, shareWithEmail = '') => {
  const existingFolders = await listUserDriveFolders(accessToken);
  let createdAny = false;

  let rootFolder = existingFolders.find((f) => f.name === 'SKzBOT Social Photos' || f.name === 'AutoReply AI Social Photos');
  if (!rootFolder) {
    rootFolder = await createDriveFolder(accessToken, 'SKzBOT Social Photos', shareWithEmail);
    createdAny = true;
  } else if (shareWithEmail && shareWithEmail.trim()) {
    await shareDriveFileWithEmail(accessToken, rootFolder.id, shareWithEmail.trim(), 'writer');
  }

  let upcomingFolder = existingFolders.find(
    (f) => f.name === 'Upcoming Post' && Array.isArray(f.parents) && f.parents.includes(rootFolder.id)
  );
  if (!upcomingFolder) {
    upcomingFolder = await createDriveFolder(accessToken, 'Upcoming Post', shareWithEmail, rootFolder.id);
    createdAny = true;
  } else if (shareWithEmail && shareWithEmail.trim()) {
    await shareDriveFileWithEmail(accessToken, upcomingFolder.id, shareWithEmail.trim(), 'writer');
  }

  let postedFolder = existingFolders.find(
    (f) => f.name === 'Posted Content' && Array.isArray(f.parents) && f.parents.includes(rootFolder.id)
  );
  if (!postedFolder) {
    postedFolder = await createDriveFolder(accessToken, 'Posted Content', shareWithEmail, rootFolder.id);
    createdAny = true;
  } else if (shareWithEmail && shareWithEmail.trim()) {
    await shareDriveFileWithEmail(accessToken, postedFolder.id, shareWithEmail.trim(), 'writer');
  }

  const allFolders = await listUserDriveFolders(accessToken).catch(() => existingFolders);
  return {
    rootFolder,
    upcomingFolder,
    postedFolder,
    upcomingUrl: upcomingFolder.webViewLink || `https://drive.google.com/drive/folders/${upcomingFolder.id}`,
    postedUrl: postedFolder.webViewLink || `https://drive.google.com/drive/folders/${postedFolder.id}`,
    createdAny,
    foldersList: allFolders
  };
};

/* Ensure an Auto-Post Content Spreadsheet exists (reuses existing on old accounts, creates on new) */
export const ensureAutoReplyContentSheet = async (
  accessToken,
  shareWithEmail = '',
  existingSheets = null
) => {
  const sheetsList = Array.isArray(existingSheets)
    ? existingSheets
    : await listUserSpreadsheets(accessToken);
  const existing = sheetsList.find((s) => s.name === 'SKzBOT Social Content Queue' || s.name === 'AutoReply AI Social Content Queue');
  if (existing) {
    if (shareWithEmail && shareWithEmail.trim()) {
      await shareDriveFileWithEmail(accessToken, existing.id, shareWithEmail.trim(), 'writer');
    }
    const url = existing.webViewLink || `https://docs.google.com/spreadsheets/d/${existing.id}/edit`;
    return {
      ...existing,
      webViewLink: url,
      created: false,
      sheetsList
    };
  }
  const created = await createAutoPostSpreadsheet(
    accessToken,
    'SKzBOT Social Content Queue',
    shareWithEmail
  );
  return {
    ...created,
    created: true,
    sheetsList: [created, ...sheetsList]
  };
};

/* Ensure target spreadsheet has a "Content" tab with standard Auto-Post headers */
export const ensureContentTabOnSpreadsheet = async (accessToken, spreadsheetId) => {
  const cleanId = extractGoogleId(spreadsheetId);
  if (!accessToken || !cleanId) return false;
  try {
    const metaRes = await fetch(
      `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(cleanId)}?fields=sheets.properties.title`,
      { headers: { Authorization: `Bearer ${accessToken}` } }
    );
    if (!metaRes.ok) return false;
    const meta = await metaRes.json();
    const hasContentTab = (meta.sheets || []).some(
      (s) => String(s?.properties?.title || '') === 'Content'
    );
    if (!hasContentTab) {
      const addRes = await fetch(
        `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(cleanId)}:batchUpdate`,
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${accessToken}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            requests: [{ addSheet: { properties: { title: 'Content' } } }]
          })
        }
      );
      if (!addRes.ok) return false;
      await fetch(
        `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(cleanId)}/values/Content!A1:F1?valueInputOption=USER_ENTERED`,
        {
          method: 'PUT',
          headers: {
            Authorization: `Bearer ${accessToken}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            values: [['Title', 'Caption', 'Media_URL', 'Platforms', 'Scheduled_At', 'Status']]
          })
        }
      );
    }
    return true;
  } catch {
    return false;
  }
};

/* Append or Update a Content row directly using user's live Google OAuth token */
export const upsertContentSheetRow = async (accessToken, spreadsheetId, rowObj, options = {}) => {
  const cleanId = extractGoogleId(spreadsheetId);
  if (!accessToken || !cleanId) {
    return { ok: false, reason: 'Missing Google access token or Spreadsheet ID' };
  }
  const tabOk = await ensureContentTabOnSpreadsheet(accessToken, cleanId);
  if (!tabOk) {
    return { ok: false, reason: 'Could not access or create Content tab on spreadsheet' };
  }

  const forceAppend = Boolean(options?.forceAppend);
  const scheduledAtToMatch = String(options?.scheduledAtToMatch || '').trim();
  const rowValues = [
    String(rowObj.Title || 'Social Media Post'),
    String(rowObj.Caption || ''),
    String(rowObj.Media_URL || ''),
    String(rowObj.Platforms || ''),
    String(rowObj.Scheduled_At || ''),
    String(rowObj.Status || 'Posted')
  ];

  try {
    let matchRowIndex = -1;
    if (!forceAppend) {
      const readRes = await fetch(
        `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(cleanId)}/values/Content!A1:F2000`,
        { headers: { Authorization: `Bearer ${accessToken}` } }
      );
      if (readRes.status === 401) {
        return { ok: false, authExpired: true, reason: 'Google session expired. Please reconnect in Google Drive & AI Keys.' };
      }
      const readData = readRes.ok ? await readRes.json() : { values: [] };
      const rows = Array.isArray(readData.values) ? readData.values : [];
      const targetCaption = rowValues[1].trim();
      const targetMediaUrl = rowValues[2].trim();
      const targetMediaId = extractGoogleId(targetMediaUrl);

      for (let i = 1; i < rows.length; i++) {
        const rowStatus = String(rows[i]?.[5] || '').trim().toLowerCase();
        const isPendingScheduled = rowStatus === 'scheduled' || rowStatus === 'scheduled in sheet' || rowStatus === 'pending';
        if (!isPendingScheduled) continue;

        const rowCaption = String(rows[i]?.[1] || '').trim();
        const rowMediaUrl = String(rows[i]?.[2] || '').trim();
        const rowMediaId = extractGoogleId(rowMediaUrl);
        const rowScheduledAt = String(rows[i]?.[4] || '').trim();

        if (targetMediaUrl && (rowMediaUrl === targetMediaUrl || (targetMediaId && rowMediaId === targetMediaId))) {
          matchRowIndex = i + 1;
          break;
        }
        if (
          !targetMediaUrl &&
          targetCaption &&
          rowCaption === targetCaption &&
          (
            !scheduledAtToMatch ||
            rowScheduledAt === scheduledAtToMatch ||
            parseBdScheduleMs(rowScheduledAt) === parseBdScheduleMs(scheduledAtToMatch)
          )
        ) {
          matchRowIndex = i + 1;
          break;
        }
      }
    }

    if (matchRowIndex >= 2) {
      const putRes = await fetch(
        `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(cleanId)}/values/Content!A${matchRowIndex}:F${matchRowIndex}?valueInputOption=USER_ENTERED`,
        {
          method: 'PUT',
          headers: {
            Authorization: `Bearer ${accessToken}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({ values: [rowValues] })
        }
      );
      if (putRes.status === 401) {
        return { ok: false, authExpired: true, reason: 'Google session expired. Please reconnect in Google Drive & AI Keys.' };
      }
      if (!putRes.ok) {
        const err = await putRes.json().catch(() => ({}));
        return { ok: false, reason: err?.error?.message || `HTTP ${putRes.status}` };
      }
      return { ok: true, mode: 'updated', row: matchRowIndex };
    }

    const appendRes = await fetch(
      `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(cleanId)}/values/Content!A:F:append?valueInputOption=USER_ENTERED&insertDataOption=INSERT_ROWS`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ values: [rowValues] })
      }
    );
    if (appendRes.status === 401) {
      return { ok: false, authExpired: true, reason: 'Google session expired. Please reconnect in Google Drive & AI Keys.' };
    }
    if (!appendRes.ok) {
      const err = await appendRes.json().catch(() => ({}));
      return { ok: false, reason: err?.error?.message || `HTTP ${appendRes.status}` };
    }
    return { ok: true, mode: 'appended' };
  } catch (err) {
    return { ok: false, reason: err?.message || 'Google Sheets API request failed' };
  }
};

/* Move a Google Drive file cleanly from Upcoming Post folder to Posted Content folder */
export const moveDriveFileToFolder = async (accessToken, fileIdOrUrl, targetFolderIdOrUrl) => {
  const fileId = extractGoogleId(fileIdOrUrl);
  const targetFolderId = extractGoogleId(targetFolderIdOrUrl);
  if (!fileId) {
    return { ok: true, skipped: true };
  }
  if (!accessToken || !targetFolderId) {
    return { ok: false, reason: 'Missing Google Drive token or destination folder ID' };
  }
  try {
    const metaRes = await fetch(
      `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}?fields=id,parents,trashed&supportsAllDrives=true`,
      { headers: { Authorization: `Bearer ${accessToken}` } }
    );
    if (metaRes.status === 401) {
      return { ok: false, authExpired: true, reason: 'Google Drive session expired. Please reconnect in Google Drive & AI Keys.' };
    }
    const meta = metaRes.ok ? await metaRes.json() : {};
    if (meta.trashed) {
      return { ok: true, skipped: true };
    }
    if (Array.isArray(meta.parents) && meta.parents.includes(targetFolderId)) {
      return { ok: true, alreadyMoved: true };
    }

    const prevParents = Array.isArray(meta.parents) ? meta.parents.join(',') : '';
    const params = new URLSearchParams({
      addParents: targetFolderId,
      supportsAllDrives: 'true',
      fields: 'id,parents'
    });
    if (prevParents) {
      params.set('removeParents', prevParents);
    }
    let moveRes = await fetch(
      `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}?${params.toString()}`,
      {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${accessToken}` }
      }
    );
    if (!moveRes.ok && prevParents && (moveRes.status === 403 || moveRes.status === 404)) {
      const retryParams = new URLSearchParams({
        addParents: targetFolderId,
        supportsAllDrives: 'true',
        fields: 'id,parents'
      });
      moveRes = await fetch(
        `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}?${retryParams.toString()}`,
        {
          method: 'PATCH',
          headers: { Authorization: `Bearer ${accessToken}` }
        }
      );
    }
    if (moveRes.status === 401) {
      return { ok: false, authExpired: true, reason: 'Google Drive session expired. Please reconnect in Google Drive & AI Keys.' };
    }
    if (!moveRes.ok) {
      const err = await moveRes.json().catch(() => ({}));
      return { ok: false, reason: err?.error?.message || `HTTP ${moveRes.status}` };
    }
    return { ok: true };
  } catch (err) {
    return { ok: false, reason: err?.message || 'Google Drive move failed' };
  }
};

export const uploadImageToDrive = async (accessToken, file, folderId = '') => {
  const metadata = {
    name: file.name,
    mimeType: file.type || 'image/jpeg'
  };
  if (folderId && folderId.trim()) {
    metadata.parents = [folderId.trim()];
  }

  const form = new FormData();
  form.append('metadata', new Blob([JSON.stringify(metadata)], { type: 'application/json' }));
  form.append('file', file);

  const uploadRes = await fetch(
    'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name,webViewLink,webContentLink',
    {
      method: 'POST',
      headers: { Authorization: `Bearer ${accessToken}` },
      body: form
    }
  );

  if (!uploadRes.ok) {
    const errBody = await uploadRes.json().catch(() => ({}));
    throw new Error(errBody?.error?.message || 'Failed to upload photo to Google Drive');
  }

  const uploaded = await uploadRes.json();

  /* Make readable via link so Meta Graph API can fetch the image URL */
  await fetch(`https://www.googleapis.com/drive/v3/files/${uploaded.id}/permissions`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({ role: 'reader', type: 'anyone' })
  }).catch(() => {});

  return {
    id: uploaded.id,
    name: uploaded.name,
    directUrl: `https://drive.google.com/uc?export=view&id=${uploaded.id}`,
    webViewLink: uploaded.webViewLink || `https://drive.google.com/file/d/${uploaded.id}/view`
  };
};

