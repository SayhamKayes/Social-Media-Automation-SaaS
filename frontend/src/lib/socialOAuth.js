/* 1-Click OAuth 2.0 Popup & Backend Token Exchange Helper (Meta FB/IG/WA + LinkedIn) */

const CALLBACK_STORAGE_KEY = 'saas_oauth_callback_result';
const STATE_PREFIX = 'saas_oauth_';

/* Called in main.jsx before React mounts when an OAuth popup redirects back to origin */
export const handleOAuthPopupCallback = () => {
  if (typeof window === 'undefined') return false;
  const params = new URLSearchParams(window.location.search);
  const state = params.get('state') || '';
  if (!state.startsWith(STATE_PREFIX)) return false;

  const payload = {
    type: 'SAAS_SOCIAL_OAUTH_CALLBACK',
    state,
    code: params.get('code') || '',
    error: params.get('error') || '',
    errorDescription: params.get('error_description') || params.get('error_reason') || '',
    ts: Date.now()
  };

  try {
    localStorage.setItem(CALLBACK_STORAGE_KEY, JSON.stringify(payload));
  } catch {
    /* ignore storage error */
  }

  try {
    if (window.opener && !window.opener.closed) {
      window.opener.postMessage(payload, window.location.origin);
    }
  } catch {
    /* ignore cross-window restriction */
  }

  const root = document.getElementById('root');
  if (root) {
    root.innerHTML =
      '<div style="min-height:100vh;display:flex;align-items:center;justify-content:center;background:#020617;color:#e2e8f0;font-family:system-ui,sans-serif;font-size:14px;">Completing connection... This window will close automatically.</div>';
  }

  setTimeout(() => {
    try {
      window.close();
    } catch {
      /* ignore */
    }
  }, 150);

  return true;
};

export const startSocialOAuthPopup = async ({
  platform,
  metaAppId = '',
  linkedinClientId = '',
  includeLinkedInOrgScope = false,
  webhookUrl = '',
  userId = '',
  verifyToken = 'socialsaas_secret'
}) => {
  const isLinkedIn = platform === 'linkedin';
  const provider = isLinkedIn ? 'linkedin' : 'meta';

  if (isLinkedIn && !String(linkedinClientId || '').trim()) {
    throw new Error('LinkedIn Client ID is not configured yet in Master Admin Console -> Master APIs & Gateway.');
  }
  if (!isLinkedIn && !String(metaAppId || '').trim()) {
    throw new Error('Meta App ID is not configured yet in Master Admin Console -> Master APIs & Gateway.');
  }
  if (!String(webhookUrl || '').trim()) {
    throw new Error('Auto-Post / OAuth Webhook URL is not configured in Master Admin Console.');
  }

  const redirectUri = `${window.location.origin}/`;
  const state = `${STATE_PREFIX}${platform}_${Math.random().toString(36).slice(2, 10)}_${Date.now()}`;

  let authUrl = '';
  if (isLinkedIn) {
    const scopes = includeLinkedInOrgScope
      ? 'openid profile email w_member_social rw_organization_admin w_organization_social'
      : 'openid profile email w_member_social';
    const qs = new URLSearchParams({
      response_type: 'code',
      client_id: String(linkedinClientId).trim(),
      redirect_uri: redirectUri,
      state,
      scope: scopes
    });
    authUrl = `https://www.linkedin.com/oauth/v2/authorization?${qs.toString()}`;
  } else {
    let scope = 'pages_show_list,pages_manage_posts,pages_read_engagement,pages_messaging';
    if (platform === 'instagram') {
      scope = 'pages_show_list,pages_read_engagement,instagram_basic,instagram_content_publish,instagram_manage_messages';
    } else if (platform === 'whatsapp') {
      scope = 'business_management,whatsapp_business_management,whatsapp_business_messaging';
    }
    const qs = new URLSearchParams({
      client_id: String(metaAppId).trim(),
      redirect_uri: redirectUri,
      state,
      scope,
      response_type: 'code'
    });
    authUrl = `https://www.facebook.com/v20.0/dialog/oauth?${qs.toString()}`;
  }

  try {
    localStorage.removeItem(CALLBACK_STORAGE_KEY);
  } catch {
    /* ignore */
  }

  const width = 580;
  const height = 700;
  const left = Math.max(0, Math.round(window.screenX + (window.outerWidth - width) / 2));
  const top = Math.max(0, Math.round(window.screenY + (window.outerHeight - height) / 2));
  const popup = window.open(
    authUrl,
    `saas_oauth_${platform}`,
    `width=${width},height=${height},left=${left},top=${top},menubar=no,toolbar=no,status=no,resizable=yes,scrollbars=yes`
  );

  if (!popup) {
    throw new Error('Popup was blocked by your browser. Please allow popups for this site and try again.');
  }

  const callbackData = await new Promise((resolve, reject) => {
    let settled = false;
    let pollTimer = null;

    const cleanup = () => {
      window.removeEventListener('message', onMessage);
      window.removeEventListener('storage', onStorage);
      if (pollTimer) clearInterval(pollTimer);
    };

    const finishWith = (data) => {
      if (settled || !data || data.state !== state) return;
      settled = true;
      cleanup();
      try {
        localStorage.removeItem(CALLBACK_STORAGE_KEY);
      } catch {
        /* ignore */
      }
      try {
        if (!popup.closed) popup.close();
      } catch {
        /* ignore */
      }
      if (data.error) {
        reject(new Error(data.errorDescription || data.error || 'Authorization was declined.'));
        return;
      }
      if (!data.code) {
        reject(new Error('No authorization code returned from OAuth provider.'));
        return;
      }
      resolve(data);
    };

    const onMessage = (event) => {
      if (event.origin !== window.location.origin) return;
      if (event.data?.type === 'SAAS_SOCIAL_OAUTH_CALLBACK') {
        finishWith(event.data);
      }
    };

    const onStorage = (event) => {
      if (event.key !== CALLBACK_STORAGE_KEY || !event.newValue) return;
      try {
        finishWith(JSON.parse(event.newValue));
      } catch {
        /* ignore */
      }
    };

    window.addEventListener('message', onMessage);
    window.addEventListener('storage', onStorage);

    pollTimer = setInterval(() => {
      try {
        const raw = localStorage.getItem(CALLBACK_STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed?.state === state) {
            finishWith(parsed);
            return;
          }
        }
      } catch {
        /* ignore */
      }
      if (popup.closed && !settled) {
        settled = true;
        cleanup();
        reject(new Error('Sign-in popup closed before authorization completed.'));
      }
    }, 300);
  });

  const res = await fetch(String(webhookUrl).trim(), {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'ngrok-skip-browser-warning': 'true'
    },
    body: JSON.stringify({
      action: 'social_oauth_exchange',
      provider,
      platform,
      code: callbackData.code,
      redirect_uri: redirectUri,
      user_id: userId || null,
      verify_token: verifyToken || 'socialsaas_secret'
    })
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`OAuth Exchange Webhook returned HTTP ${res.status}${errText ? `: ${errText.slice(0, 180)}` : ''}`);
  }

  const json = await res.json().catch(() => null);
  if (!json || json.ok === false) {
    throw new Error(json?.error || 'Could not complete OAuth token exchange.');
  }

  return json;
};

