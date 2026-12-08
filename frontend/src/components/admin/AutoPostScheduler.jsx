import React, { useState, useEffect, useRef } from 'react';
import {
  CalendarClock,
  Send,
  Facebook,
  Instagram,
  Linkedin,
  Image as ImageIcon,
  FileSpreadsheet,
  FolderGit2,
  Plus,
  Trash2,
  CheckCircle2,
  Clock,
  AlertCircle,
  Upload,
  Play,
  Link2,
  X,
  ChevronDown,
  Check,
  Lock,
  ArrowUpRight
} from 'lucide-react';
import { getPagePlatform } from './SocialMediaManager';
import { supabase, isSupabaseConfigured } from '../../lib/supabaseClient';
import { getEffectiveUserQuota, fetchSupabaseQuotaUsage, incrementQuotaUsage } from '../../lib/knowledgeLibrary';
import {
  getSavedGoogleSession,
  uploadImageToDrive,
  upsertContentSheetRow,
  moveDriveFileToFolder
} from '../../lib/googleWorkspaceApi';
import ScheduleDateTimePicker from './ScheduleDateTimePicker';

/* Helper to extract Sheet ID or Drive Folder ID from a full URL or raw ID */
const extractGoogleId = (urlOrId = '') => {
  const trimmed = String(urlOrId).trim();
  if (!trimmed) return '';
  const sheetMatch = trimmed.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
  if (sheetMatch) return sheetMatch[1];
  const folderMatch = trimmed.match(/\/folders\/([a-zA-Z0-9-_]+)/);
  if (folderMatch) return folderMatch[1];
  const fileMatch = trimmed.match(/\/file\/d\/([a-zA-Z0-9-_]+)/);
  if (fileMatch) return fileMatch[1];
  return trimmed;
};

export default function AutoPostScheduler({
  pages = [],
  userProfile = null,
  livePackages = null,
  userPermissions = null,
  onUpgradePlan,
  onOpenIntegrations
}) {
  const fileInputRef = useRef(null);
  const rawPlanTier = String(userProfile?.plan_tier || 'free').toLowerCase();
  const canUseDriveSync = userPermissions?.features ? Boolean(userPermissions.features.allow_drive_sync) : ['starter', 'business', 'agency'].includes(rawPlanTier);
  const canUseIgPost = userPermissions?.features ? Boolean(userPermissions.features.allow_instagram) : ['starter', 'business', 'agency'].includes(rawPlanTier);
  const canUseLiPost = userPermissions?.features ? Boolean(userPermissions.features.allow_linkedin) : ['business', 'agency'].includes(rawPlanTier);

  /* Master Auto-Post Webhook inherited dynamically from Admin Panel (platform_settings) */
  const [masterAutoPostWebhook, setMasterAutoPostWebhook] = useState(
    'https://social-automation-saas-dfg4.onrender.com/webhook/social-auto-post'
  );

  /* User's Connected Google Sheet Link & Upcoming/Posted Google Drive Folder Links */
  const [googleSheetLink, setGoogleSheetLink] = useState(
    () => localStorage.getItem('saas_user_sheet_link') || ''
  );
  const [googleDriveFolderLink, setGoogleDriveFolderLink] = useState(
    () => localStorage.getItem('saas_user_drive_upcoming_link') || localStorage.getItem('saas_user_drive_link') || ''
  );
  const [googleDrivePostedLink, setGoogleDrivePostedLink] = useState(
    () => localStorage.getItem('saas_user_drive_posted_link') || ''
  );

  /* Scheduled & Published Posts State */
  const [posts, setPosts] = useState(() => {
    try {
      const saved = localStorage.getItem('saas_scheduled_posts');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  /* Post Composer States */
  const [title, setTitle] = useState('');
  const [caption, setCaption] = useState('');
  const [mediaUrl, setMediaUrl] = useState('');
  const [uploadedFileName, setUploadedFileName] = useState('');
  const [uploadedFilePreview, setUploadedFilePreview] = useState('');
  const [uploadingToDrive, setUploadingToDrive] = useState(false);
  const [selectedPlatforms, setSelectedPlatforms] = useState(['facebook', 'instagram', 'linkedin']);
  const [publishMode, setPublishMode] = useState('schedule'); /* 'now' | 'schedule' */
  const [scheduledAt, setScheduledAt] = useState(() => {
    return new Date(Date.now() + 3600 * 1000 * 2).toISOString().slice(0, 16);
  });

  const [platformDropdownOpen, setPlatformDropdownOpen] = useState(false);
  const platformDropdownRef = useRef(null);

  useEffect(() => {
    const handleOutside = (ev) => {
      if (platformDropdownRef.current && !platformDropdownRef.current.contains(ev.target)) {
        setPlatformDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const [submitting, setSubmitting] = useState(false);
  const [triggeringId, setTriggeringId] = useState(null);
  const [toastMsg, setToastMsg] = useState('');
  const [warnMsg, setWarnMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  /* Google OAuth Session (Managed in Google Drive & AI Keys tab) */
  const userId = userProfile?.id || 'default';
  const [googleSession, setGoogleSession] = useState(() => getSavedGoogleSession(userId));

  /* Load Admin Master Auto-Post Webhook & User's Saved Sheet/Drive Links from Supabase */
  useEffect(() => {
    const loadDynamicConfigs = async () => {
      setGoogleSession(getSavedGoogleSession(userId));
      setGoogleSheetLink(localStorage.getItem('saas_user_sheet_link') || '');
      setGoogleDriveFolderLink(
        localStorage.getItem('saas_user_drive_upcoming_link') || localStorage.getItem('saas_user_drive_link') || ''
      );
      setGoogleDrivePostedLink(localStorage.getItem('saas_user_drive_posted_link') || '');
      if (!isSupabaseConfigured()) return;
      try {
        const { data } = await supabase.from('platform_settings').select('*');
        if (data && data.length > 0) {
          const map = {};
          data.forEach(item => {
            map[item.setting_key] = item.setting_value;
          });
          if (map.autopost_webhook_url) {
            setMasterAutoPostWebhook(map.autopost_webhook_url);
          }
          const uid = userProfile?.id || 'default';
          if (Object.prototype.hasOwnProperty.call(map, `user_sheet_link_${uid}`)) {
            const sl = (map[`user_sheet_link_${uid}`] || '').trim();
            setGoogleSheetLink(sl);
            if (sl) localStorage.setItem('saas_user_sheet_link', sl);
            else localStorage.removeItem('saas_user_sheet_link');
          }
          const upcomingVal = (map[`user_drive_upcoming_link_${uid}`] ?? map[`user_drive_link_${uid}`] ?? '').trim();
          if (
            Object.prototype.hasOwnProperty.call(map, `user_drive_upcoming_link_${uid}`) ||
            Object.prototype.hasOwnProperty.call(map, `user_drive_link_${uid}`)
          ) {
            setGoogleDriveFolderLink(upcomingVal);
            if (upcomingVal) {
              localStorage.setItem('saas_user_drive_upcoming_link', upcomingVal);
              localStorage.setItem('saas_user_drive_link', upcomingVal);
            } else {
              localStorage.removeItem('saas_user_drive_upcoming_link');
              localStorage.removeItem('saas_user_drive_link');
            }
          }
          if (Object.prototype.hasOwnProperty.call(map, `user_drive_posted_link_${uid}`)) {
            const pl = (map[`user_drive_posted_link_${uid}`] || '').trim();
            setGoogleDrivePostedLink(pl);
            if (pl) localStorage.setItem('saas_user_drive_posted_link', pl);
            else localStorage.removeItem('saas_user_drive_posted_link');
          }
          if (map[`user_scheduled_posts_${uid}`]) {
            try {
              const parsed = JSON.parse(map[`user_scheduled_posts_${uid}`]);
              if (Array.isArray(parsed)) setPosts(parsed);
            } catch {
              /* ignore parse error */
            }
          }
        }
      } catch (err) {
        console.warn('AutoPost config sync notice:', err);
      }
    };

    loadDynamicConfigs();
    const handleLinksUpdated = () => loadDynamicConfigs();
    window.addEventListener('saas-google-links-updated', handleLinksUpdated);
    return () => window.removeEventListener('saas-google-links-updated', handleLinksUpdated);
  }, [userProfile?.id, userId]);

  const persistPosts = async (updatedPosts) => {
    setPosts(updatedPosts);
    const serialized = JSON.stringify(updatedPosts);
    localStorage.setItem('saas_scheduled_posts', serialized);

    if (isSupabaseConfigured() && userProfile?.id) {
      try {
        await supabase.from('platform_settings').upsert(
          {
            setting_key: `user_scheduled_posts_${userProfile.id}`,
            setting_value: serialized,
            updated_at: new Date().toISOString()
          },
          { onConflict: 'setting_key' }
        );
      } catch (err) {
        console.warn('Could not sync posts to Supabase:', err);
      }
    }
  };

  /* Connected Accounts Check */
  const fbConnected = pages.filter(p => getPagePlatform(p) === 'facebook');
  const igConnected = pages.filter(p => getPagePlatform(p) === 'instagram');
  const liConnected = pages.filter(p => getPagePlatform(p) === 'linkedin');

  const togglePlatform = (platId) => {
    setSelectedPlatforms(prev =>
      prev.includes(platId) ? prev.filter(p => p !== platId) : [...prev, platId]
    );
  };

  /* Handle Local Photo Upload from User's PC -> Upload to Google Drive -> Auto-fill Drive Link */
  const handleLocalFileSelect = async (e) => {
    const convertNonJpegToJpeg = async (rawFile) => {
      const mime = String(rawFile.type || '').toLowerCase();
      if (mime === 'image/jpeg' || mime === 'image/jpg') return rawFile;
      return new Promise((resolve) => {
        const img = new Image();
        const objUrl = URL.createObjectURL(rawFile);
        img.onload = () => {
          try {
            const canvas = document.createElement('canvas');
            canvas.width = img.naturalWidth || img.width;
            canvas.height = img.naturalHeight || img.height;
            const ctx = canvas.getContext('2d');
            ctx.fillStyle = '#FFFFFF';
            ctx.fillRect(0, 0, canvas.width, canvas.height);
            ctx.drawImage(img, 0, 0);
            canvas.toBlob(
              (blob) => {
                URL.revokeObjectURL(objUrl);
                if (!blob) { resolve(rawFile); return; }
                const jpgName = rawFile.name.replace(/\.[^.]+$/, '') + '.jpg';
                resolve(new File([blob], jpgName, { type: 'image/jpeg' }));
              },
              'image/jpeg',
              0.92
            );
          } catch {
            URL.revokeObjectURL(objUrl);
            resolve(rawFile);
          }
        };
        img.onerror = () => {
          URL.revokeObjectURL(objUrl);
          resolve(rawFile);
        };
        img.src = objUrl;
      });
    };

    const rawFile = e.target.files?.[0];
    if (!rawFile) return;
    const file = await convertNonJpegToJpeg(rawFile);

    setErrorMsg('');
    setToastMsg('');
    setUploadingToDrive(true);
    setUploadedFileName(file.name);

    const reader = new FileReader();
    reader.onload = async (event) => {
      const base64DataUrl = event.target?.result || '';
      setUploadedFilePreview(base64DataUrl);

      const folderId = extractGoogleId(googleDriveFolderLink) || '';
      const sheetId = extractGoogleId(googleSheetLink);

      try {
        let generatedDriveLink = '';

        /* 1. Upload directly via connected Google Drive OAuth session if signed in */
        if (googleSession?.accessToken) {
          try {
            const driveResult = await uploadImageToDrive(googleSession.accessToken, file, folderId);
            generatedDriveLink = driveResult.directUrl || driveResult.webViewLink;
          } catch (driveErr) {
            console.warn('Direct Drive API upload fallback to n8n:', driveErr);
          }
        }

        /* 2. Fallback to Admin's n8n Auto-Post & Drive Webhook */
        if (!generatedDriveLink && masterAutoPostWebhook) {
          try {
            const response = await fetch(masterAutoPostWebhook, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                action: 'upload_to_drive',
                file_name: file.name,
                mime_type: file.type,
                file_base64: base64DataUrl,
                drive_folder_link: googleDriveFolderLink,
                drive_folder_id: folderId || 'root',
                google_sheet_link: googleSheetLink,
                google_sheet_id: sheetId
              })
            });
            if (response.ok) {
              const resJson = await response.json().catch(() => ({}));
              if (resJson.drive_file_url || resJson.webViewLink) {
                generatedDriveLink = resJson.drive_file_url || resJson.webViewLink;
              }
            }
          } catch {
            /* Fallback when n8n webhook is not responding synchronously */
          }
        }

        if (!generatedDriveLink) {
          setUploadedFilePreview('');
          setErrorMsg(
            'Google Drive upload failed: Connect your Google account above via "Connect Google Drive & Sheets" OR bind a valid Google Drive credential to the Upload node in n8n.'
          );
          return;
        }

        setMediaUrl(generatedDriveLink);
        setToastMsg(
          `Photo "${file.name}" uploaded to Google Drive and link automatically pasted!`
        );
      } catch (err) {
        setErrorMsg('Failed to process local photo: ' + (err.message || 'Error'));
      } finally {
        setUploadingToDrive(false);
        setTimeout(() => setToastMsg(''), 4500);
      }
    };

    reader.readAsDataURL(file);
  };

  const dispatchToN8n = async (postPayload) => {
    if (!masterAutoPostWebhook) {
      return { ok: false, error: 'Auto-Post Webhook URL is not configured in Admin Panel -> Master APIs & Gateway.' };
    }
    try {
      const pickActive = (list) => list.find((p) => p.is_active !== false && Boolean(p.page_access_token)) || list[0];
      const activeFb = pickActive(fbConnected);
      const activeIg = pickActive(igConnected);
      const activeLi = pickActive(liConnected);
      const credentials = {
        facebook: activeFb ? { page_id: activeFb.page_id, access_token: activeFb.page_access_token } : null,
        instagram: activeIg ? { ig_user_id: activeIg.page_id, access_token: activeIg.page_access_token } : null,
        linkedin: activeLi ? { author_urn: activeLi.page_id, access_token: activeLi.page_access_token } : null
      };

      const isoScheduledAt = (postPayload.publishMode || publishMode) === 'schedule' && postPayload.scheduledAt
        ? new Date(postPayload.scheduledAt).toISOString()
        : '';

      const res = await fetch(masterAutoPostWebhook, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'ngrok-skip-browser-warning': 'true'
        },
        body: JSON.stringify({
          action: 'publish_or_append_sheet',
          user_id: userProfile?.id || null,
          quota_already_counted: true,
          publishMode: postPayload.publishMode || publishMode,
          ...postPayload,
          scheduledAt: isoScheduledAt,
          sheet_already_logged: Boolean(postPayload.sheet_already_logged),
          drive_already_moved: Boolean(postPayload.drive_already_moved),
          notification_email: userProfile?.email || '',
          google_sheet_link: googleSheetLink,
          content_sheet_id: extractGoogleId(googleSheetLink),
          google_drive_folder_link: googleDriveFolderLink,
          drive_folder_id: extractGoogleId(googleDriveFolderLink),
          upcoming_folder_id: extractGoogleId(googleDriveFolderLink),
          posted_folder_id: extractGoogleId(googleDrivePostedLink),
          credentials
        })
      });

      if (!res.ok) {
        const errTxt = await res.text().catch(() => '');
        return { ok: false, error: `n8n Webhook returned HTTP ${res.status}${errTxt ? `: ${errTxt.slice(0, 160)}` : ''}` };
      }
      const resJson = await res.json().catch(() => null);
      if (resJson) {
        const warns = Array.isArray(resJson.warnings) ? [...resJson.warnings] : [];
        if (resJson.sheet_ok === false && resJson.sheet_error && !warns.some((w) => w.includes(resJson.sheet_error))) {
          warns.push(`Google Sheet: ${resJson.sheet_error}`);
        }
        if (resJson.ok === false) {
          const reasons = [];
          if (Array.isArray(resJson.failed) && resJson.failed.length > 0) {
            reasons.push(...resJson.failed.map((f) => `${f.channel}: ${f.reason}`));
          }
          reasons.push(...warns);
          if (resJson.skip_reason) reasons.push(resJson.skip_reason);
          return {
            ok: false,
            error: reasons.length > 0 ? reasons.join(' | ') : (resJson.message || 'Auto-Post workflow reported an error.')
          };
        }
        return { ok: true, data: resJson, warnings: warns };
      }
      return { ok: true, data: null, warnings: [] };
    } catch (err) {
      return {
        ok: false,
        error: `Could not reach n8n Webhook (${err.message || 'Network/CORS blocked'}). Check if n8n workflow is Active and HTTPS URL is reachable.`
      };
    }
  };

  const handleCreatePost = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setWarnMsg('');
    setToastMsg('');

    const usage = await fetchSupabaseQuotaUsage(userProfile?.id || 'default');
    const effQuota = getEffectiveUserQuota(userProfile, usage, livePackages);
    if (effQuota.postLimit < 9999 && usage.postsUsed >= effQuota.postLimit) {
      setErrorMsg(
        `Monthly Auto-Post Limit Reached (${usage.postsUsed}/${effQuota.postLimit} posts used on ${effQuota.planName}). Please upgrade your subscription package to schedule more posts.`
      );
      return;
    }

    if (!caption.trim()) {
      setErrorMsg('Please enter a post caption before scheduling or publishing.');
      return;
    }
    if (selectedPlatforms.length === 0) {
      setErrorMsg('Please select at least one target platform (Facebook, Instagram, or LinkedIn).');
      return;
    }

    const validPlatforms = selectedPlatforms.filter((plat) => {
      if (plat === 'facebook') return fbConnected.some((p) => Boolean(p.page_id && p.page_access_token));
      if (plat === 'instagram') return igConnected.some((p) => Boolean(p.page_id && p.page_access_token));
      if (plat === 'linkedin') return liConnected.some((p) => Boolean(p.page_id && p.page_access_token));
      return false;
    });
    if (publishMode === 'now' && validPlatforms.length === 0) {
      setErrorMsg('No connected Facebook/Instagram/LinkedIn account with a valid Access Token found. Connect a channel first in Social Media Accounts.');
      return;
    }
    if (publishMode === 'now' && selectedPlatforms.includes('instagram') && validPlatforms.includes('instagram') && !mediaUrl.trim()) {
      setErrorMsg('Instagram requires a public Image URL or uploaded Google Drive photo.');
      return;
    }

    setSubmitting(true);
    const activeToken = googleSession?.accessToken || '';
    const sheetId = extractGoogleId(googleSheetLink);
    const postedFolderId = extractGoogleId(googleDrivePostedLink);
    const scheduledIso = publishMode === 'schedule' && scheduledAt ? new Date(scheduledAt).toISOString() : '';

    const newPost = {
      id: `post_${Date.now()}`,
      title: title.trim() || 'Social Media Post',
      caption: caption.trim(),
      mediaUrl: mediaUrl.trim(),
      fileName: uploadedFileName || '',
      platforms: [...selectedPlatforms],
      sheetSynced: Boolean(googleSheetLink),
      driveSynced: Boolean(googleDriveFolderLink || mediaUrl),
      scheduledAt: publishMode === 'now' ? '' : scheduledIso,
      status: publishMode === 'now' ? 'Published' : 'Scheduled in Sheet',
      createdAt: new Date().toISOString()
    };

    const clientWarnings = [];
    let sheetAlreadyLogged = false;
    let driveAlreadyMoved = false;

    /* For Schedule mode, update user's Google Sheet directly if connected so no n8n OAuth expiry blocks it */
    if (publishMode === 'schedule' && activeToken && sheetId) {
      const shRes = await upsertContentSheetRow(activeToken, sheetId, {
        Title: newPost.title,
        Caption: newPost.caption,
        Media_URL: newPost.mediaUrl,
        Platforms: newPost.platforms.join(', '),
        Scheduled_At: scheduledIso,
        Status: 'Scheduled'
      });
      if (shRes.ok) {
        sheetAlreadyLogged = true;
      } else if (shRes.reason) {
        clientWarnings.push(`Google Sheet: ${shRes.reason}`);
      }
    }

    /* For Direct Publish with live Google session, let n8n publish FB/IG/LI first, then browser moves photo & logs Sheet cleanly */
    if (publishMode === 'now' && activeToken && sheetId) {
      sheetAlreadyLogged = true;
    }
    if (publishMode === 'now' && activeToken && newPost.mediaUrl && postedFolderId) {
      driveAlreadyMoved = true;
    }

    const dispatchRes = await dispatchToN8n({
      ...newPost,
      publishMode,
      sheet_already_logged: sheetAlreadyLogged,
      drive_already_moved: driveAlreadyMoved
    });
    if (!dispatchRes.ok) {
      setSubmitting(false);
      setErrorMsg(dispatchRes.error);
      return;
    }

    if (publishMode === 'now' && activeToken) {
      if (newPost.mediaUrl && postedFolderId) {
        const mvRes = await moveDriveFileToFolder(activeToken, newPost.mediaUrl, postedFolderId);
        if (!mvRes.ok && mvRes.reason) clientWarnings.push(`Drive Move: ${mvRes.reason}`);
      }
      if (sheetId) {
        const shRes = await upsertContentSheetRow(activeToken, sheetId, {
          Title: newPost.title,
          Caption: newPost.caption,
          Media_URL: newPost.mediaUrl,
          Platforms: newPost.platforms.join(', '),
          Scheduled_At: '',
          Status: 'Posted'
        });
        if (!shRes.ok && shRes.reason) clientWarnings.push(`Google Sheet: ${shRes.reason}`);
      }
    }

    await incrementQuotaUsage(userProfile?.id || 'default', { messages: 0, tokens: 0, posts: 1 });
    const updated = [newPost, ...posts];
    await persistPosts(updated);

    const allWarns = [...clientWarnings, ...(dispatchRes.warnings || [])];
    if (allWarns.length > 0) {
      setWarnMsg(allWarns.join(' | '));
    }

    const publishedChans = Array.isArray(dispatchRes.data?.published) && dispatchRes.data.published.length > 0
      ? ` (${dispatchRes.data.published.join(', ')})`
      : '';
    setToastMsg(
      publishMode === 'now'
        ? `Post published successfully${publishedChans}!`
        : 'Post scheduled & saved to Google Sheet cleanly!'
    );

    setTitle('');
    setCaption('');
    setMediaUrl('');
    setUploadedFileName('');
    setUploadedFilePreview('');
    setSubmitting(false);
    setTimeout(() => setToastMsg(''), 4500);
  };

  const handleTriggerNow = async (post) => {
    setErrorMsg('');
    setWarnMsg('');
    setTriggeringId(post.id);
    const activeToken = googleSession?.accessToken || '';
    const sheetId = extractGoogleId(googleSheetLink);
    const postedFolderId = extractGoogleId(googleDrivePostedLink);
    const sheetAlreadyLogged = Boolean(activeToken && sheetId);
    const driveAlreadyMoved = Boolean(activeToken && post.mediaUrl && postedFolderId);

    const dispatchRes = await dispatchToN8n({
      ...post,
      publishMode: 'now',
      status: 'Published',
      sheet_already_logged: sheetAlreadyLogged,
      drive_already_moved: driveAlreadyMoved
    });
    if (!dispatchRes.ok) {
      setTriggeringId(null);
      setErrorMsg(dispatchRes.error);
      return;
    }

    const clientWarnings = [];
    if (activeToken) {
      if (post.mediaUrl && postedFolderId) {
        const mvRes = await moveDriveFileToFolder(activeToken, post.mediaUrl, postedFolderId);
        if (!mvRes.ok && mvRes.reason) clientWarnings.push(`Drive Move: ${mvRes.reason}`);
      }
      if (sheetId) {
        const shRes = await upsertContentSheetRow(activeToken, sheetId, {
          Title: post.title,
          Caption: post.caption,
          Media_URL: post.mediaUrl,
          Platforms: Array.isArray(post.platforms) ? post.platforms.join(', ') : String(post.platforms || ''),
          Scheduled_At: post.scheduledAt || '',
          Status: 'Posted'
        });
        if (!shRes.ok && shRes.reason) clientWarnings.push(`Google Sheet: ${shRes.reason}`);
      }
    }

    const updated = posts.map(p => (p.id === post.id ? { ...p, status: 'Published' } : p));
    await persistPosts(updated);
    setTriggeringId(null);
    const allWarns = [...clientWarnings, ...(dispatchRes.warnings || [])];
    if (allWarns.length > 0) {
      setWarnMsg(allWarns.join(' | '));
    }
    setToastMsg(`"${post.title}" published across selected platforms!`);
    setTimeout(() => setToastMsg(''), 3500);
  };

  const handleDeletePost = async (postId) => {
    const updated = posts.filter(p => p.id !== postId);
    await persistPosts(updated);
    setToastMsg('Post removed from queue.');
    setTimeout(() => setToastMsg(''), 3000);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2.5">
            <h2 className="text-2xl font-bold text-white tracking-tight">Auto Post &amp; Content Scheduler</h2>
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
              Drive &rarr; Sheet &rarr; FB • IG • LinkedIn
            </span>
          </div>
          <p className="text-sm text-slate-400 mt-1">
            Upload photos from your PC directly to Google Drive, auto-paste the Drive link into your Google Sheet, and publish across Facebook, Instagram, and LinkedIn.
          </p>
        </div>

        {/* Connection Status Badges (Managed in Google Drive & AI Keys tab) */}
        <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
          <span className={`px-2.5 py-1 rounded-full text-[11px] font-bold border flex items-center space-x-1.5 ${
            googleSheetLink.trim()
              ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
              : 'bg-amber-500/15 text-amber-300 border-amber-500/30'
          }`}>
            <FileSpreadsheet className="w-3.5 h-3.5" />
            <span>{googleSheetLink.trim() ? 'Sheet Connected' : 'Sheet Not Connected'}</span>
          </span>
          <span className={`px-2.5 py-1 rounded-full text-[11px] font-bold border flex items-center space-x-1.5 ${
            (googleSession?.accessToken || googleDriveFolderLink.trim())
              ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
              : 'bg-amber-500/15 text-amber-300 border-amber-500/30'
          }`}>
            <FolderGit2 className="w-3.5 h-3.5" />
            <span>
              {googleSession?.accessToken
                ? `Drive Connected (${googleSession.email ? googleSession.email.split('@')[0] : 'OAuth'})`
                : googleDriveFolderLink.trim()
                  ? 'Drive Folder Linked'
                  : 'Drive Not Connected'}
            </span>
          </span>
          {onOpenIntegrations && (
            <button
              type="button"
              onClick={onOpenIntegrations}
              className="px-3 py-1 rounded-xl bg-slate-900 hover:bg-slate-800 text-indigo-300 border border-slate-700 text-[11px] font-bold inline-flex items-center space-x-1 transition"
            >
              <span>Manage Drive &amp; Sheet</span>
              <ArrowUpRight className="w-3 h-3" />
            </button>
          )}
        </div>
      </div>

      {/* Feedback Banner */}
      {toastMsg && (
        <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-300 text-xs flex items-center space-x-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{toastMsg}</span>
        </div>
      )}

      {warnMsg && (
        <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/25 text-amber-300 text-xs flex items-center space-x-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{warnMsg}</span>
        </div>
      )}

      {errorMsg && (
        <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-300 text-xs flex items-center space-x-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* POST COMPOSER & SCHEDULED QUEUE */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left 5 Cols: New Post Composer */}
          <div className="lg:col-span-5 p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-4 self-start">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-white flex items-center space-x-2">
                <Plus className="w-4 h-4 text-indigo-400" />
                <span>Create &amp; Schedule Post</span>
              </h3>
              {onOpenIntegrations && (
                <button
                  type="button"
                  onClick={onOpenIntegrations}
                  className="text-[11px] text-indigo-400 hover:text-indigo-300 font-semibold"
                >
                  {googleSheetLink.trim() ? 'Sheet & Drive Active' : 'Connect Sheet & Drive'}
                </button>
              )}
            </div>

            <form onSubmit={handleCreatePost} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1.5">
                  Campaign / Post Title
                </label>
                <input
                  type="text"
                  placeholder="e.g. New Collection Launch"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white text-xs focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1.5">
                  Post Caption &amp; Hashtags
                </label>
                <textarea
                  rows={4}
                  required
                  placeholder="Write your post caption here..."
                  value={caption}
                  onChange={(e) => setCaption(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white text-xs focus:outline-none focus:border-indigo-500"
                />
              </div>

              {/* Photo Upload from Local PC + Auto-Generated Google Drive Link */}
              <div className="space-y-2.5 p-3.5 rounded-xl bg-slate-950 border border-slate-800">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold uppercase tracking-wider text-slate-300 flex items-center space-x-1.5">
                    <ImageIcon className="w-3.5 h-3.5 text-indigo-400" />
                    <span>Post Photo</span>
                  </label>

                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleLocalFileSelect}
                    className="hidden"
                  />
                  {canUseDriveSync ? (
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      disabled={uploadingToDrive}
                      className="inline-flex items-center space-x-1.5 px-3.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold transition shadow-sm"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      <span>{uploadingToDrive ? 'Uploading...' : 'Upload'}</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onUpgradePlan && onUpgradePlan()}
                      className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/30 text-[11px] font-bold transition"
                    >
                      <Lock className="w-3 h-3" />
                      <span>Starter+ Required (Drive Sync)</span>
                    </button>
                  )}
                </div>

                {uploadedFilePreview && (
                  <div className="relative rounded-xl overflow-hidden border border-slate-800 bg-slate-900 p-2 flex items-center space-x-3">
                    <img
                      src={uploadedFilePreview}
                      alt="Uploaded preview"
                      className="w-14 h-14 object-cover rounded-lg shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-bold text-emerald-400 truncate">{uploadedFileName}</p>
                      <p className="text-[10px] text-slate-400">
                        Synced to Google Drive &amp; linked to Spreadsheet
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setUploadedFilePreview('');
                        setUploadedFileName('');
                        setMediaUrl('');
                      }}
                      className="p-1 rounded-lg bg-slate-800 text-slate-400 hover:text-white"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}

                <div>
                  <label className="block text-[10px] font-semibold uppercase tracking-wider text-slate-400 mb-1 flex items-center space-x-1">
                    <Link2 className="w-3 h-3 text-indigo-400" />
                    <span>Google Drive Image Link (Auto-filled on Upload or Paste Manually)</span>
                  </label>
                  <input
                    type="text"
                    placeholder="https://drive.google.com/file/d/... (Auto-pasted when you upload a photo)"
                    value={mediaUrl}
                    onChange={(e) => setMediaUrl(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-800 text-white text-xs font-mono focus:outline-none focus:border-indigo-500"
                  />
                </div>
              </div>

              {/* Target Platforms Dropdown (Icon + Name) */}
              <div ref={platformDropdownRef} className="relative">
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-2">
                  Target Social Platforms
                </label>
                <button
                  type="button"
                  onClick={() => setPlatformDropdownOpen(prev => !prev)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 hover:border-indigo-500/60 text-white text-xs font-semibold flex items-center justify-between gap-2 transition"
                >
                  <div className="flex flex-wrap items-center gap-2 min-w-0">
                    {selectedPlatforms.length === 0 ? (
                      <span className="text-slate-500">Select target social platforms...</span>
                    ) : (
                      [
                        { id: 'facebook', label: 'Facebook', icon: Facebook, color: 'text-blue-400', bg: 'bg-blue-500/15 border-blue-500/30' },
                        { id: 'instagram', label: 'Instagram', icon: Instagram, color: 'text-pink-400', bg: 'bg-pink-500/15 border-pink-500/30' },
                        { id: 'linkedin', label: 'LinkedIn', icon: Linkedin, color: 'text-sky-400', bg: 'bg-sky-500/15 border-sky-500/30' }
                      ]
                        .filter(p => selectedPlatforms.includes(p.id))
                        .map((plat) => {
                          const Icon = plat.icon;
                          return (
                            <span
                              key={plat.id}
                              className={`inline-flex items-center space-x-1.5 px-2 py-0.5 rounded-lg border text-[11px] font-bold ${plat.bg}`}
                            >
                              <Icon className={`w-3.5 h-3.5 ${plat.color}`} />
                              <span>{plat.label}</span>
                            </span>
                          );
                        })
                    )}
                  </div>
                  <ChevronDown className={`w-4 h-4 text-slate-400 shrink-0 transition-transform ${platformDropdownOpen ? 'rotate-180' : ''}`} />
                </button>

                {platformDropdownOpen && (
                  <div className="absolute z-30 mt-1.5 w-full rounded-xl bg-slate-950 border border-slate-700 shadow-2xl overflow-hidden divide-y divide-slate-800/80">
                    {[
                      { id: 'facebook', label: 'Facebook', icon: Facebook, color: 'text-blue-400', count: fbConnected.length, locked: false },
                      { id: 'instagram', label: 'Instagram', icon: Instagram, color: 'text-pink-400', count: igConnected.length, locked: !canUseIgPost, reqTier: 'Starter+' },
                      { id: 'linkedin', label: 'LinkedIn', icon: Linkedin, color: 'text-sky-400', count: liConnected.length, locked: !canUseLiPost, reqTier: 'Business+' }
                    ].map((plat) => {
                      const Icon = plat.icon;
                      const active = !plat.locked && selectedPlatforms.includes(plat.id);
                      return (
                        <button
                          key={plat.id}
                          type="button"
                          onClick={() => {
                            if (plat.locked) {
                              setPlatformDropdownOpen(false);
                              if (onUpgradePlan) onUpgradePlan();
                              return;
                            }
                            togglePlatform(plat.id);
                          }}
                          className={`w-full px-3.5 py-2.5 text-xs flex items-center justify-between transition ${
                            plat.locked
                              ? 'opacity-70 text-slate-400 hover:bg-slate-900'
                              : active
                                ? 'bg-indigo-600/15 text-white'
                                : 'text-slate-300 hover:bg-slate-900'
                          }`}
                        >
                          <div className="flex items-center space-x-2.5">
                            <Icon className={`w-4 h-4 ${plat.color}`} />
                            <span className="font-bold">{plat.label}</span>
                            <span className="text-[10px] text-slate-500">
                              {plat.locked
                                ? `(Requires ${plat.reqTier})`
                                : `(${plat.count > 0 ? `${plat.count} connected` : 'not connected'})`}
                            </span>
                          </div>
                          {plat.locked ? (
                            <span className="inline-flex items-center space-x-1 px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-300 border border-amber-500/30 text-[9px] font-bold">
                              <Lock className="w-2.5 h-2.5" />
                              <span>Locked</span>
                            </span>
                          ) : (
                            <div className={`w-4 h-4 rounded flex items-center justify-center border ${
                              active ? 'bg-indigo-600 border-indigo-500 text-white' : 'border-slate-700 bg-slate-900'
                            }`}>
                              {active && <Check className="w-3 h-3" />}
                            </div>
                          )}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Publish Mode */}
              <div className="grid grid-cols-2 gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setPublishMode('schedule')}
                  className={`py-2 px-3 rounded-xl text-xs font-bold border transition flex items-center justify-center space-x-1.5 ${
                    publishMode === 'schedule'
                      ? 'bg-purple-600/20 border-purple-500 text-purple-200'
                      : 'bg-slate-950 border-slate-800 text-slate-400'
                  }`}
                >
                  <Clock className="w-3.5 h-3.5" />
                  <span>Schedule to Sheet</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPublishMode('now')}
                  className={`py-2 px-3 rounded-xl text-xs font-bold border transition flex items-center justify-center space-x-1.5 ${
                    publishMode === 'now'
                      ? 'bg-emerald-600/20 border-emerald-500 text-emerald-200'
                      : 'bg-slate-950 border-slate-800 text-slate-400'
                  }`}
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Publish Now</span>
                </button>
              </div>

              {publishMode === 'schedule' && (
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1.5">
                    Scheduled Date &amp; Time
                  </label>
                  <ScheduleDateTimePicker
                    value={scheduledAt}
                    onChange={(val) => setScheduledAt(val)}
                  />
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold transition shadow-lg shadow-indigo-600/30 flex items-center justify-center space-x-2"
              >
                <Send className="w-4 h-4" />
                <span>
                  {submitting
                    ? 'Syncing with Sheet & Drive...'
                    : publishMode === 'now'
                      ? 'Publish Now & Sync to Sheet'
                      : 'Save to Google Sheet & Schedule'}
                </span>
              </button>
            </form>
          </div>

          {/* Right 7 Cols: Scheduled & Published Posts List */}
          <div className="lg:col-span-7 rounded-2xl bg-slate-900 border border-slate-800 overflow-hidden self-start">
            <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between">
              <h3 className="text-sm font-bold text-white flex items-center space-x-2">
                <CalendarClock className="w-4 h-4 text-indigo-400" />
                <span>Scheduled &amp; Published Posts ({posts.length})</span>
              </h3>
              <span className="text-[11px] text-slate-400">
                {googleSheetLink ? 'Connected to Google Sheet' : 'Local Queue Active'}
              </span>
            </div>

            {posts.length === 0 ? (
              <div className="p-12 text-center space-y-2">
                <CalendarClock className="w-10 h-10 text-slate-600 mx-auto" />
                <p className="text-sm font-bold text-slate-300">No Scheduled Posts Yet</p>
                <p className="text-xs text-slate-500 max-w-sm mx-auto">
                  Upload a photo from your PC on the left, write your caption, and schedule it directly to your Google Sheet.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-slate-800">
                {posts.map((post) => (
                  <div key={post.id} className="p-5 space-y-3 hover:bg-slate-800/30 transition">
                    <div className="flex items-start justify-between gap-3">
                      <div className="space-y-1">
                        <div className="flex items-center space-x-2">
                          <h4 className="text-sm font-bold text-white">{post.title}</h4>
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            post.status === 'Published'
                              ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                              : 'bg-amber-500/15 text-amber-300 border border-amber-500/30'
                          }`}>
                            {post.status}
                          </span>
                        </div>
                        <p className="text-xs text-slate-300 line-clamp-2 leading-relaxed">
                          {post.caption}
                        </p>
                        {post.mediaUrl && (
                          <p className="text-[11px] text-indigo-400 font-mono truncate max-w-md">
                            Drive Link: {post.mediaUrl}
                          </p>
                        )}
                      </div>

                      <div className="flex items-center space-x-1.5 shrink-0">
                        {post.status !== 'Published' && (
                          <button
                            type="button"
                            onClick={() => handleTriggerNow(post)}
                            disabled={triggeringId === post.id}
                            className="inline-flex items-center space-x-1 px-2.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-[11px] font-bold transition"
                          >
                            <Play className="w-3 h-3" />
                            <span>{triggeringId === post.id ? 'Posting...' : 'Post Now'}</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => handleDeletePost(post.id)}
                          className="p-1.5 rounded-lg bg-slate-800 hover:bg-rose-500/20 text-rose-400 transition"
                          title="Delete Post"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-800/60 text-[11px]">
                      <div className="flex items-center space-x-1.5">
                        <span className="text-slate-500">Platforms:</span>
                        {post.platforms.includes('facebook') && (
                          <span className="px-2 py-0.5 rounded bg-blue-500/10 text-blue-400 font-semibold">Facebook</span>
                        )}
                        {post.platforms.includes('instagram') && (
                          <span className="px-2 py-0.5 rounded bg-pink-500/10 text-pink-400 font-semibold">Instagram</span>
                        )}
                        {post.platforms.includes('linkedin') && (
                          <span className="px-2 py-0.5 rounded bg-sky-500/10 text-sky-400 font-semibold">LinkedIn</span>
                        )}
                      </div>

                      <span className="text-slate-400 font-mono">
                        Schedule: {post.scheduledAt ? post.scheduledAt.replace('T', ' ') : 'Immediate'}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
    </div>
  );
}
