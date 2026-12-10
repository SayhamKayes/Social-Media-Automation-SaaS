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
  ChevronLeft,
  ChevronRight,
  Check,
  Lock,
  ArrowUpRight,
  Heart,
  MessageCircle,
  Share2,
  Bookmark,
  MoreHorizontal,
  Globe,
  Repeat2,
  ThumbsUp,
  Smartphone,
  BadgeCheck,
  Eye
} from 'lucide-react';
import { getPagePlatform } from './SocialMediaManager';
import { supabase, isSupabaseConfigured } from '../../lib/supabaseClient';
import { getEffectiveUserQuota, fetchSupabaseQuotaUsage, incrementQuotaUsage } from '../../lib/knowledgeLibrary';
import {
  getSavedGoogleSession,
  saveGoogleSession,
  extractGoogleId,
  parseBdScheduleMs,
  toBdPickerValue,
  formatBdSheetDateTime,
  formatBdUiDisplay,
  uploadImageToDrive,
  upsertContentSheetRow,
  moveDriveFileToFolder
} from '../../lib/googleWorkspaceApi';
import ScheduleDateTimePicker from './ScheduleDateTimePicker';
import { IPhone17ProMax } from '../ui/apple-iphone-17-pro';

const FRAME_SWATCH = {
  graphite: '#363839',
  silver: '#D1D5DB',
  gold: '#E96A45',
  blue: '#0066F7'
};

const POSTS_PER_PAGE = 10;
const LOCK_TTL_MS = 120000;
const inFlightPostLocks = new Map();

const acquirePostLock = (key) => {
  if (!key) return true;
  const now = Date.now();
  const memTs = inFlightPostLocks.get(key) || 0;
  if (now - memTs < LOCK_TTL_MS) return false;
  try {
    const stored = Number(localStorage.getItem(`saas_post_lock_${key}`) || 0);
    if (stored && now - stored < LOCK_TTL_MS) return false;
    localStorage.setItem(`saas_post_lock_${key}`, String(now));
  } catch {
    /* ignore */
  }
  inFlightPostLocks.set(key, now);
  return true;
};

const releasePostLock = (key) => {
  if (!key) return;
  inFlightPostLocks.delete(key);
  try {
    localStorage.removeItem(`saas_post_lock_${key}`);
  } catch {
    /* ignore */
  }
};

const DEFAULT_SAMPLE_CAPTION =
  'Upgrade your daily workflow with our latest Smart Automation Collection. Seamless speed, modern design, and effortless social publishing.\n\n#NewLaunch #SocialAutomation #DigitalGrowth #SmartWorkflow';

const DEFAULT_SAMPLE_IMAGE =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 800"><defs><linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#312e81"/><stop offset="50%" stop-color="#6d28d9"/><stop offset="100%" stop-color="#db2777"/></linearGradient><linearGradient id="card" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#ffffff" stop-opacity="0.18"/><stop offset="100%" stop-color="#ffffff" stop-opacity="0.05"/></linearGradient></defs><rect width="800" height="800" fill="url(#bg)"/><circle cx="650" cy="140" r="180" fill="#f472b6" opacity="0.22"/><circle cx="150" cy="680" r="210" fill="#38bdf8" opacity="0.18"/><rect x="85" y="130" width="630" height="540" rx="44" fill="url(#card)" stroke="#ffffff" stroke-opacity="0.25" stroke-width="2"/><rect x="135" y="185" width="175" height="44" rx="22" fill="#ffffff" fill-opacity="0.2"/><text x="222" y="214" text-anchor="middle" fill="#ffffff" font-family="system-ui,sans-serif" font-size="18" font-weight="700" letter-spacing="2">FEATURED</text><text x="135" y="340" fill="#ffffff" font-family="system-ui,sans-serif" font-size="68" font-weight="800">Smart Social</text><text x="135" y="420" fill="#e0e7ff" font-family="system-ui,sans-serif" font-size="64" font-weight="800">Auto-Publish</text><text x="135" y="492" fill="#f5d0fe" font-family="system-ui,sans-serif" font-size="26" font-weight="500">Upload a photo to replace this preview image</text><rect x="135" y="545" width="230" height="60" rx="30" fill="#ffffff"/><text x="250" y="583" text-anchor="middle" fill="#4f46e5" font-family="system-ui,sans-serif" font-size="22" font-weight="800">Explore Now</text></svg>'
  );

const readDraftFromStorage = (uid = 'default') => {
  try {
    const raw = localStorage.getItem(`saas_autopost_draft_${uid}`);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

const buildPreviewImageSources = (url = '', localPreview = '') => {
  const sources = [];
  if (localPreview && String(localPreview).trim()) {
    sources.push(String(localPreview).trim());
  }
  const cleanUrl = String(url || '').trim();
  if (cleanUrl) {
    const gId = extractGoogleId(cleanUrl);
    const isDrive = /drive\.google\.com/i.test(cleanUrl) || Boolean(gId && !/^https?:\/\//i.test(cleanUrl));
    if (gId && isDrive) {
      sources.push(`https://lh3.googleusercontent.com/d/${gId}=w1000`);
      sources.push(`https://drive.google.com/thumbnail?id=${gId}&sz=w1000`);
      sources.push(`https://drive.google.com/uc?export=view&id=${gId}`);
    } else {
      sources.push(cleanUrl);
    }
  }
  return [...new Set(sources)];
};

const renderCaptionHashtags = (text = '', tagClass = 'text-sky-600') => {
  const parts = String(text || '').split(/(#[a-zA-Z0-9_]+)/g);
  return parts.map((part, idx) =>
    part.startsWith('#') ? (
      <span key={idx} className={`font-medium ${tagClass}`}>
        {part}
      </span>
    ) : (
      <React.Fragment key={idx}>{part}</React.Fragment>
    )
  );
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

  /* Post Composer States (persisted across tab switches per user) */
  const initUid = userProfile?.id || 'default';
  const initDraft = readDraftFromStorage(initUid);
  const [title, setTitle] = useState(() => initDraft?.title || '');
  const [caption, setCaption] = useState(() => initDraft?.caption || '');
  const [mediaUrl, setMediaUrl] = useState(() => initDraft?.mediaUrl || '');
  const [uploadedFileName, setUploadedFileName] = useState(() => initDraft?.uploadedFileName || '');
  const [uploadedFilePreview, setUploadedFilePreview] = useState(() => initDraft?.uploadedFilePreview || '');
  const [uploadingToDrive, setUploadingToDrive] = useState(false);
  const [selectedPlatforms, setSelectedPlatforms] = useState(() =>
    Array.isArray(initDraft?.selectedPlatforms) && initDraft.selectedPlatforms.length > 0
      ? initDraft.selectedPlatforms
      : ['facebook', 'instagram', 'linkedin']
  );
  const [publishMode, setPublishMode] = useState(() => initDraft?.publishMode || 'schedule'); /* 'now' | 'schedule' */
  const [scheduledAt, setScheduledAt] = useState(() => {
    return initDraft?.scheduledAt || toBdPickerValue(Date.now() + 3600 * 1000 * 2);
  });
  const autoRunningRef = useRef(false);
  const latestStateRef = useRef({});

  const [platformDropdownOpen, setPlatformDropdownOpen] = useState(false);
  const platformDropdownRef = useRef(null);

  useEffect(() => {
    const handleOutside = (ev) => {
      if (platformDropdownRef.current && !platformDropdownRef.current.contains(ev.target)) {
        setPlatformDropdownOpen(false);
      }
      if (previewDropdownRef.current && !previewDropdownRef.current.contains(ev.target)) {
        setPreviewDropdownOpen(false);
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

  /* Mobile Preview & Scheduled/Published Posts Modal States */
  const [previewPlatform, setPreviewPlatform] = useState('instagram');
  const [previewDropdownOpen, setPreviewDropdownOpen] = useState(false);
  const previewDropdownRef = useRef(null);
  const [viewedPost, setViewedPost] = useState(null);
  const [dynamicIslandSize, setDynamicIslandSize] = useState('default');
  const [frameColor, setFrameColor] = useState('graphite');
  const [previewImgIdx, setPreviewImgIdx] = useState(0);
  const [driveBlobUrl, setDriveBlobUrl] = useState('');
  const [postsModalOpen, setPostsModalOpen] = useState(false);
  const [postsPage, setPostsPage] = useState(1);

  const cycleDynamicIsland = () => {
    const sizes = ['default', 'expanded', 'large', 'ultra'];
    const currentIndex = sizes.indexOf(dynamicIslandSize);
    setDynamicIslandSize(sizes[(currentIndex + 1) % sizes.length]);
  };

  useEffect(() => {
    const totalPgs = Math.max(1, Math.ceil(posts.length / POSTS_PER_PAGE));
    if (postsPage > totalPgs) setPostsPage(totalPgs);
  }, [posts.length, postsPage]);

  useEffect(() => {
    if (!postsModalOpen) return undefined;
    const onKeyDown = (ev) => {
      if (ev.key === 'Escape') setPostsModalOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [postsModalOpen]);

  /* Google OAuth Session (Managed in Google Drive & AI Keys tab) */
  const userId = userProfile?.id || 'default';
  const [googleSession, setGoogleSession] = useState(() => getSavedGoogleSession(userId));

  /* Persist Composer Draft automatically so switching tabs never loses unsaved edits */
  useEffect(() => {
    const key = `saas_autopost_draft_${userId}`;
    const hasAnyDraft = Boolean(
      title.trim() ||
      caption.trim() ||
      mediaUrl.trim() ||
      uploadedFileName.trim() ||
      uploadedFilePreview
    );
    if (!hasAnyDraft) {
      try {
        localStorage.removeItem(key);
      } catch {
        /* ignore storage error */
      }
      return;
    }
    const payload = {
      title,
      caption,
      mediaUrl,
      uploadedFileName,
      uploadedFilePreview:
        uploadedFilePreview && uploadedFilePreview.length <= 200000 ? uploadedFilePreview : '',
      selectedPlatforms,
      publishMode,
      scheduledAt
    };
    try {
      localStorage.setItem(key, JSON.stringify(payload));
    } catch {
      try {
        localStorage.setItem(key, JSON.stringify({ ...payload, uploadedFilePreview: '' }));
      } catch {
        /* ignore quota exceeded */
      }
    }
  }, [userId, title, caption, mediaUrl, uploadedFileName, uploadedFilePreview, selectedPlatforms, publishMode, scheduledAt]);

  const handleClearDraft = () => {
    setTitle('');
    setCaption('');
    setMediaUrl('');
    setUploadedFileName('');
    setUploadedFilePreview('');
    setErrorMsg('');
    setWarnMsg('');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
    try {
      localStorage.removeItem(`saas_autopost_draft_${userId}`);
    } catch {
      /* ignore */
    }
    setToastMsg('Draft cleared.');
    setTimeout(() => setToastMsg(''), 2500);
  };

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
        const liveSession = getSavedGoogleSession(userId);
        if (liveSession !== googleSession) setGoogleSession(liveSession);
        if (liveSession?.accessToken) {
          try {
            const driveResult = await uploadImageToDrive(liveSession.accessToken, file, folderId);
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

      const bdScheduledAt = (postPayload.publishMode || publishMode) === 'schedule' && postPayload.scheduledAt
        ? formatBdSheetDateTime(postPayload.scheduledAt)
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
          scheduledAt: bdScheduledAt,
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
    if (submitting) return;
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

    const submitLockKey = `create_${userId}_${caption.trim().slice(0, 40)}_${extractGoogleId(mediaUrl.trim()) || 'text'}_${publishMode}`;
    if (!acquirePostLock(submitLockKey)) {
      return;
    }

    setSubmitting(true);
    const liveSession = getSavedGoogleSession(userId);
    setGoogleSession(liveSession);
    const activeToken = liveSession?.accessToken || '';
    const sheetId = extractGoogleId(googleSheetLink);
    const postedFolderId = extractGoogleId(googleDrivePostedLink);
    const mediaDriveId = extractGoogleId(mediaUrl.trim());
    const scheduledBd = publishMode === 'schedule' && scheduledAt ? formatBdSheetDateTime(scheduledAt) : '';

    const newPost = {
      id: `post_${Date.now()}`,
      title: title.trim() || 'Social Media Post',
      caption: caption.trim(),
      mediaUrl: mediaUrl.trim(),
      fileName: uploadedFileName || '',
      platforms: [...selectedPlatforms],
      sheetSynced: Boolean(googleSheetLink),
      driveSynced: Boolean(googleDriveFolderLink || mediaUrl),
      scheduledAt: publishMode === 'now' ? '' : scheduledBd,
      status: publishMode === 'now' ? 'Published' : 'Scheduled in Sheet',
      createdAt: new Date().toISOString()
    };

    const clientWarnings = [];
    let sheetAlreadyLogged = false;
    let driveAlreadyMoved = false;

    /* For Schedule mode, always append a new row directly so earlier Scheduled/Posted rows remain intact */
    if (publishMode === 'schedule' && activeToken && sheetId) {
      const shRes = await upsertContentSheetRow(
        activeToken,
        sheetId,
        {
          Title: newPost.title,
          Caption: newPost.caption,
          Media_URL: newPost.mediaUrl,
          Platforms: newPost.platforms.join(', '),
          Scheduled_At: scheduledBd,
          Status: 'Scheduled'
        },
        { forceAppend: true }
      );
      if (shRes.ok) {
        sheetAlreadyLogged = true;
      } else {
        if (shRes.authExpired) {
          saveGoogleSession(userId, null);
          setGoogleSession(null);
        }
        if (shRes.reason) clientWarnings.push(`Google Sheet: ${shRes.reason}`);
      }
    }

    /* For Direct Publish with live Google session, let n8n publish FB/IG/LI first, then browser moves photo & appends Sheet cleanly */
    if (publishMode === 'now' && activeToken && sheetId) {
      sheetAlreadyLogged = true;
    }
    if (publishMode === 'now' && activeToken && mediaDriveId && postedFolderId) {
      driveAlreadyMoved = true;
    }

    const dispatchRes = await dispatchToN8n({
      ...newPost,
      publishMode,
      sheet_already_logged: sheetAlreadyLogged,
      drive_already_moved: driveAlreadyMoved
    });
    if (!dispatchRes.ok) {
      releasePostLock(submitLockKey);
      setSubmitting(false);
      setErrorMsg(dispatchRes.error);
      return;
    }

    if (publishMode === 'now' && activeToken) {
      if (mediaDriveId && postedFolderId) {
        const mvRes = await moveDriveFileToFolder(activeToken, newPost.mediaUrl, postedFolderId);
        if (!mvRes.ok) {
          if (mvRes.authExpired) {
            saveGoogleSession(userId, null);
            setGoogleSession(null);
          }
          if (mvRes.reason) clientWarnings.push(`Drive Move: ${mvRes.reason}`);
        }
      }
      if (sheetId) {
        const shRes = await upsertContentSheetRow(
          activeToken,
          sheetId,
          {
            Title: newPost.title,
            Caption: newPost.caption,
            Media_URL: newPost.mediaUrl,
            Platforms: newPost.platforms.join(', '),
            Scheduled_At: '',
            Status: 'Posted'
          },
          { forceAppend: true }
        );
        if (!shRes.ok) {
          if (shRes.authExpired) {
            saveGoogleSession(userId, null);
            setGoogleSession(null);
          }
          if (shRes.reason) clientWarnings.push(`Google Sheet: ${shRes.reason}`);
        }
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
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
    try {
      localStorage.removeItem(`saas_autopost_draft_${userId}`);
    } catch {
      /* ignore */
    }
    setSubmitting(false);
    setTimeout(() => releasePostLock(submitLockKey), 8000);
    setTimeout(() => setToastMsg(''), 4500);
  };

  const handleTriggerNow = async (post, overrideList = null) => {
    if (!acquirePostLock(post.id)) return;
    setErrorMsg('');
    setWarnMsg('');
    setTriggeringId(post.id);

    /* Guard against cross-tab / n8n duplicate execution using fresh Supabase status before calling webhook */
    let sourceList = Array.isArray(overrideList) ? overrideList : posts;
    if (isSupabaseConfigured() && userProfile?.id) {
      try {
        const { data: freshRow } = await supabase
          .from('platform_settings')
          .select('setting_value')
          .eq('setting_key', `user_scheduled_posts_${userProfile.id}`)
          .maybeSingle();
        if (freshRow?.setting_value) {
          const parsedFresh = JSON.parse(freshRow.setting_value);
          if (Array.isArray(parsedFresh)) {
            sourceList = parsedFresh;
            const matchRemote = parsedFresh.find((p) => p.id === post.id);
            const remoteSt = String(matchRemote?.status || '').toLowerCase();
            if (remoteSt === 'published' || remoteSt === 'publishing') {
              setPosts(parsedFresh);
              localStorage.setItem('saas_scheduled_posts', JSON.stringify(parsedFresh));
              setTriggeringId(null);
              releasePostLock(post.id);
              return;
            }
          }
        }
      } catch {
        /* ignore pre-check error */
      }
    }

    /* Mark Publishing in Supabase BEFORE calling n8n so n8n Schedule Trigger & tab switches cannot double-post */
    const prevStatus = post.status || 'Scheduled in Sheet';
    const inFlightList = sourceList.map((p) => (p.id === post.id ? { ...p, status: 'Publishing' } : p));
    await persistPosts(inFlightList);

    const liveSession = getSavedGoogleSession(userId);
    setGoogleSession(liveSession);
    const activeToken = liveSession?.accessToken || '';
    const sheetId = extractGoogleId(googleSheetLink);
    const postedFolderId = extractGoogleId(googleDrivePostedLink);
    const mediaDriveId = extractGoogleId(post.mediaUrl || '');
    const sheetAlreadyLogged = Boolean(activeToken && sheetId);
    const driveAlreadyMoved = Boolean(activeToken && mediaDriveId && postedFolderId);

    const dispatchRes = await dispatchToN8n({
      ...post,
      publishMode: 'now',
      status: 'Published',
      sheet_already_logged: sheetAlreadyLogged,
      drive_already_moved: driveAlreadyMoved
    });
    if (!dispatchRes.ok) {
      const reverted = inFlightList.map((p) => (p.id === post.id ? { ...p, status: prevStatus } : p));
      await persistPosts(reverted);
      releasePostLock(post.id);
      setTriggeringId(null);
      setErrorMsg(dispatchRes.error);
      return;
    }

    const clientWarnings = [];
    if (activeToken) {
      if (mediaDriveId && postedFolderId) {
        const mvRes = await moveDriveFileToFolder(activeToken, post.mediaUrl, postedFolderId);
        if (!mvRes.ok) {
          if (mvRes.authExpired) {
            saveGoogleSession(userId, null);
            setGoogleSession(null);
          }
          if (mvRes.reason) clientWarnings.push(`Drive Move: ${mvRes.reason}`);
        }
      }
      if (sheetId) {
        const shRes = await upsertContentSheetRow(
          activeToken,
          sheetId,
          {
            Title: post.title,
            Caption: post.caption,
            Media_URL: post.mediaUrl,
            Platforms: Array.isArray(post.platforms) ? post.platforms.join(', ') : String(post.platforms || ''),
            Scheduled_At: post.scheduledAt ? formatBdSheetDateTime(post.scheduledAt) : '',
            Status: 'Posted'
          },
          { forceAppend: false, scheduledAtToMatch: post.scheduledAt || '' }
        );
        if (!shRes.ok) {
          if (shRes.authExpired) {
            saveGoogleSession(userId, null);
            setGoogleSession(null);
          }
          if (shRes.reason) clientWarnings.push(`Google Sheet: ${shRes.reason}`);
        }
      }
    }

    const updated = inFlightList.map(p => (
      p.id === post.id
        ? { ...p, status: 'Published', needsClientGoogleSync: false, clientGoogleSynced: true }
        : p
    ));
    await persistPosts(updated);
    releasePostLock(post.id);
    setTriggeringId(null);
    const allWarns = [...clientWarnings, ...(dispatchRes.warnings || [])];
    if (allWarns.length > 0) {
      setWarnMsg(allWarns.join(' | '));
    }
    setToastMsg(`"${post.title}" published across selected platforms!`);
    setTimeout(() => setToastMsg(''), 3500);
  };

  latestStateRef.current = {
    posts,
    userProfile,
    userId,
    googleSheetLink,
    googleDrivePostedLink,
    masterAutoPostWebhook,
    fbConnected,
    igConnected,
    liConnected,
    submitting,
    triggeringId,
    handleTriggerNow,
    persistPosts
  };

  /* Automatic due-post publisher & Sheet/Drive sync loop (every 20s + on load) */
  useEffect(() => {
    const syncAndRunDuePosts = async () => {
      const st = latestStateRef.current;
      if (autoRunningRef.current || st.submitting || st.triggeringId) return;
      autoRunningRef.current = true;
      try {
        let currentPosts = Array.isArray(st.posts) ? st.posts : [];

        /* 1. Pull latest queue from Supabase first so we never duplicate a post n8n already published */
        if (isSupabaseConfigured() && st.userProfile?.id) {
          const { data } = await supabase
            .from('platform_settings')
            .select('setting_value')
            .eq('setting_key', `user_scheduled_posts_${st.userProfile.id}`)
            .maybeSingle();
          if (data?.setting_value) {
            try {
              const remotePosts = JSON.parse(data.setting_value);
              if (Array.isArray(remotePosts)) {
                currentPosts = remotePosts;
                setPosts(remotePosts);
                localStorage.setItem('saas_scheduled_posts', JSON.stringify(remotePosts));
              }
            } catch {
              /* ignore parse error */
            }
          }
        }

        /* 2. If n8n published any scheduled post on backend while Sheet/Drive was disconnected, finish client sync cleanly */
        const liveSession = getSavedGoogleSession(st.userId);
        const activeToken = liveSession?.accessToken || '';
        const sheetId = extractGoogleId(st.googleSheetLink);
        const postedFolderId = extractGoogleId(st.googleDrivePostedLink);

        if (activeToken && (sheetId || postedFolderId)) {
          let syncedAny = false;
          const syncedList = [];
          for (const p of currentPosts) {
            if (p.status === 'Published' && p.needsClientGoogleSync) {
              const mediaDriveId = extractGoogleId(p.mediaUrl || '');
              if (mediaDriveId && postedFolderId) {
                await moveDriveFileToFolder(activeToken, p.mediaUrl, postedFolderId).catch(() => {});
              }
              if (sheetId) {
                await upsertContentSheetRow(
                  activeToken,
                  sheetId,
                  {
                    Title: p.title,
                    Caption: p.caption,
                    Media_URL: p.mediaUrl,
                    Platforms: Array.isArray(p.platforms) ? p.platforms.join(', ') : String(p.platforms || ''),
                    Scheduled_At: p.scheduledAt ? formatBdSheetDateTime(p.scheduledAt) : '',
                    Status: 'Posted'
                  },
                  { forceAppend: false, scheduledAtToMatch: p.scheduledAt || '' }
                ).catch(() => {});
              }
              syncedAny = true;
              syncedList.push({ ...p, needsClientGoogleSync: false, clientGoogleSynced: true });
            } else {
              syncedList.push(p);
            }
          }
          if (syncedAny) {
            currentPosts = syncedList;
            await st.persistPosts(syncedList);
          }
        }

        /* 3. Publish earliest overdue scheduled post whose BD schedule time has arrived */
        const nowMs = Date.now();
        const duePost = currentPosts
          .filter((p) => {
            if (!p) return false;
            const stLow = String(p.status || '').toLowerCase();
            if (stLow === 'published' || stLow === 'publishing' || stLow === 'posted' || stLow === 'cancelled') return false;
            const dueMs = parseBdScheduleMs(p.scheduledAt);
            return Number.isFinite(dueMs) && nowMs >= dueMs;
          })
          .sort((a, b) => parseBdScheduleMs(a.scheduledAt) - parseBdScheduleMs(b.scheduledAt))[0];

        if (duePost) {
          const plats = Array.isArray(duePost.platforms) ? duePost.platforms : [];
          const hasValidCred = plats.some((pl) => {
            if (pl === 'facebook') return st.fbConnected?.some((c) => Boolean(c.page_id && c.page_access_token));
            if (pl === 'instagram') return st.igConnected?.some((c) => Boolean(c.page_id && c.page_access_token));
            if (pl === 'linkedin') return st.liConnected?.some((c) => Boolean(c.page_id && c.page_access_token));
            return false;
          });
          if (hasValidCred) {
            await st.handleTriggerNow(duePost, currentPosts);
          }
        }
      } finally {
        autoRunningRef.current = false;
      }
    };

    const initialTimer = setTimeout(syncAndRunDuePosts, 2000);
    const intervalId = setInterval(syncAndRunDuePosts, 20000);
    return () => {
      clearTimeout(initialTimer);
      clearInterval(intervalId);
    };
  }, [userId]);

  const handleDeletePost = async (postId) => {
    const target = posts.find(p => p.id === postId);
    const updated = posts.filter(p => p.id !== postId);
    await persistPosts(updated);
    if (viewedPost?.id === postId) {
      setViewedPost(null);
    }
    if (target && String(target.status || '').toLowerCase().includes('scheduled')) {
      const liveSession = getSavedGoogleSession(userId);
      const sheetId = extractGoogleId(googleSheetLink);
      if (liveSession?.accessToken && sheetId) {
        upsertContentSheetRow(
          liveSession.accessToken,
          sheetId,
          {
            Title: target.title,
            Caption: target.caption,
            Media_URL: target.mediaUrl,
            Platforms: Array.isArray(target.platforms) ? target.platforms.join(', ') : String(target.platforms || ''),
            Scheduled_At: target.scheduledAt ? formatBdSheetDateTime(target.scheduledAt) : '',
            Status: 'Cancelled'
          },
          { forceAppend: false, scheduledAtToMatch: target.scheduledAt || '' }
        ).catch(() => {});
      }
    }
    setToastMsg('Post removed from queue.');
    setTimeout(() => setToastMsg(''), 3000);
  };

  const handleViewPostInPreview = (post) => {
    if (!post) return;
    setViewedPost(post);
    const plats = Array.isArray(post.platforms) ? post.platforms : [];
    if (plats.length > 0 && !plats.includes(previewPlatform)) {
      setPreviewPlatform(plats[0]);
    }
    setPostsModalOpen(false);
  };

  /* Live Preview Data: viewed modal post -> live draft -> latest post -> default showcase post */
  const hasDraftContent = Boolean(title.trim() || caption.trim() || mediaUrl.trim() || uploadedFileName.trim() || uploadedFilePreview);
  const activeViewedPost = viewedPost ? (posts.find((p) => p.id === viewedPost.id) || viewedPost) : null;
  const latestPost = posts[0] || null;
  const showingLatestPost = !activeViewedPost && !hasDraftContent && Boolean(latestPost);
  const previewPost = activeViewedPost
    ? {
        caption: activeViewedPost.caption || DEFAULT_SAMPLE_CAPTION,
        mediaUrl: activeViewedPost.mediaUrl || '',
        localPreview: activeViewedPost.mediaUrl ? '' : DEFAULT_SAMPLE_IMAGE,
        scheduledAt: activeViewedPost.scheduledAt || ''
      }
    : showingLatestPost
      ? {
          caption: latestPost.caption || DEFAULT_SAMPLE_CAPTION,
          mediaUrl: latestPost.mediaUrl || '',
          localPreview: latestPost.mediaUrl ? '' : DEFAULT_SAMPLE_IMAGE,
          scheduledAt: latestPost.scheduledAt || ''
        }
      : {
          caption: caption.trim() || DEFAULT_SAMPLE_CAPTION,
          mediaUrl: mediaUrl.trim(),
          localPreview: uploadedFilePreview || (!mediaUrl.trim() ? DEFAULT_SAMPLE_IMAGE : ''),
          scheduledAt: publishMode === 'schedule' ? formatBdSheetDateTime(scheduledAt) : ''
        };

  const previewImgCandidates = buildPreviewImageSources(previewPost.mediaUrl, previewPost.localPreview);
  const previewDriveId = extractGoogleId(previewPost.mediaUrl || '');
  const activePreviewImg = driveBlobUrl || previewImgCandidates[previewImgIdx] || DEFAULT_SAMPLE_IMAGE;

  useEffect(() => {
    setPreviewImgIdx(0);
    setDriveBlobUrl('');
  }, [previewPost.mediaUrl, previewPost.localPreview]);

  /* Fallback: if public Drive CDN URLs fail, fetch binary with live OAuth token into an object URL */
  useEffect(() => {
    const token = googleSession?.accessToken || getSavedGoogleSession(userId)?.accessToken;
    const isDrive = previewDriveId && /drive\.google\.com/i.test(previewPost.mediaUrl || '');
    if (!isDrive || !token || previewPost.localPreview) return undefined;
    if (previewImgIdx < previewImgCandidates.length) return undefined;

    let cancelled = false;
    let createdUrl = '';
    fetch(`https://www.googleapis.com/drive/v3/files/${encodeURIComponent(previewDriveId)}?alt=media&supportsAllDrives=true`, {
      headers: { Authorization: `Bearer ${token}` }
    })
      .then((res) => (res.ok ? res.blob() : null))
      .then((blob) => {
        if (!cancelled && blob) {
          createdUrl = URL.createObjectURL(blob);
          setDriveBlobUrl(createdUrl);
        }
      })
      .catch(() => {});

    return () => {
      cancelled = true;
      if (createdUrl) URL.revokeObjectURL(createdUrl);
    };
  }, [previewImgIdx, previewImgCandidates.length, previewDriveId, previewPost.mediaUrl, previewPost.localPreview, googleSession, userId]);

  const bdShiftNow = new Date(Date.now() + 6 * 3600 * 1000);
  const bdH12 = bdShiftNow.getUTCHours() % 12 === 0 ? 12 : bdShiftNow.getUTCHours() % 12;
  const bdNowClock = `${bdH12}:${String(bdShiftNow.getUTCMinutes()).padStart(2, '0')}`;

  const igHandle = (igConnected[0]?.page_name || fbConnected[0]?.page_name || 'skzbot_brand')
    .replace(/\s+/g, '_')
    .toLowerCase();
  const fbPageTitle = fbConnected[0]?.page_name || 'Your Business Page';
  const liCompanyName = liConnected[0]?.page_name || fbConnected[0]?.page_name || 'Your Company Page';

  const totalPostPages = Math.max(1, Math.ceil(posts.length / POSTS_PER_PAGE));
  const paginatedPosts = posts.slice((postsPage - 1) * POSTS_PER_PAGE, postsPage * POSTS_PER_PAGE);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-white tracking-tight">Auto Post &amp; Content Scheduler</h2>
        </div>

        {/* Connection Status Badges, Manage Drive & Sheet + Scheduled & Published Posts Modal Trigger */}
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
              className="px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-indigo-300 border border-slate-700 text-[11px] font-bold inline-flex items-center space-x-1 transition"
            >
              <span>Manage Drive &amp; Sheet</span>
              <ArrowUpRight className="w-3 h-3" />
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              setPostsPage(1);
              setPostsModalOpen(true);
            }}
            className="px-3 py-1.5 rounded-xl bg-indigo-600/20 hover:bg-indigo-600/30 text-indigo-200 border border-indigo-500/40 text-[11px] font-bold inline-flex items-center space-x-1.5 transition"
          >
            <CalendarClock className="w-3.5 h-3.5 text-indigo-400" />
            <span>Scheduled &amp; Published Posts ({posts.length})</span>
          </button>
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
          <div className="lg:col-span-5 p-4 sm:p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-4 self-start">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-base font-bold text-white flex items-center space-x-2">
                <Plus className="w-4 h-4 text-indigo-400" />
                <span>Create &amp; Schedule Post</span>
              </h3>
              <div className="flex items-center space-x-2.5">
                {hasDraftContent && (
                  <button
                    type="button"
                    onClick={handleClearDraft}
                    className="inline-flex items-center space-x-1 px-2.5 py-1 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 border border-rose-500/30 text-[11px] font-bold transition"
                    title="Clear all draft inputs"
                  >
                    <Trash2 className="w-3 h-3" />
                    <span>Clear Draft</span>
                  </button>
                )}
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
                  onChange={(e) => {
                    setViewedPost(null);
                    setTitle(e.target.value);
                  }}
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
                  onChange={(e) => {
                    setViewedPost(null);
                    setCaption(e.target.value);
                  }}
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

                {(uploadedFilePreview || uploadedFileName) && (
                  <div className="relative rounded-xl overflow-hidden border border-slate-800 bg-slate-900 p-2 flex items-center space-x-3">
                    <img
                      src={uploadedFilePreview || activePreviewImg}
                      alt="Uploaded preview"
                      referrerPolicy="no-referrer"
                      className="w-14 h-14 object-cover rounded-lg shrink-0 bg-slate-800"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-bold text-emerald-400 truncate">{uploadedFileName || 'Uploaded Photo'}</p>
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
                        if (fileInputRef.current) fileInputRef.current.value = '';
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
                    Scheduled Date &amp; Time (BD Time • UTC+6)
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

          {/* Right 7 Cols: Mobile Feed Live Preview Panel (iPhone 17 Pro Max) */}
          <div className="lg:col-span-7 rounded-2xl bg-slate-900 border border-slate-800 p-4 sm:p-6 self-start">
            <div className="flex flex-col sm:flex-row items-center sm:items-start gap-6">
              {/* Left Sidebar Controls: 1. Post Preview Title -> 2. Platform Dropdown -> 3. Vertical Color Dock */}
              <div className="w-full sm:w-44 shrink-0 space-y-4">
                {/* 1st: Post Preview Title */}
                <div className="flex items-center space-x-2">
                  <Smartphone className="w-4 h-4 text-indigo-400 shrink-0" />
                  <h3 className="text-base font-bold text-white tracking-tight">Post Preview</h3>
                </div>

                {/* 2nd: Platform Selector Dropdown */}
                <div ref={previewDropdownRef} className="relative">
                  {(() => {
                    const PLAT_META = {
                      instagram: { label: 'Instagram', icon: Instagram, color: 'text-pink-400' },
                      facebook: { label: 'Facebook', icon: Facebook, color: 'text-blue-400' },
                      linkedin: { label: 'LinkedIn', icon: Linkedin, color: 'text-sky-400' }
                    };
                    const cur = PLAT_META[previewPlatform] || PLAT_META.instagram;
                    const CurIcon = cur.icon;
                    return (
                      <>
                        <button
                          type="button"
                          onClick={() => setPreviewDropdownOpen((o) => !o)}
                          className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 hover:border-indigo-500/60 text-xs font-bold text-white flex items-center justify-between transition"
                        >
                          <span className="flex items-center space-x-2">
                            <CurIcon className={`w-4 h-4 ${cur.color}`} />
                            <span>{cur.label}</span>
                          </span>
                          <ChevronDown
                            className={`w-4 h-4 text-slate-400 transition-transform ${
                              previewDropdownOpen ? 'rotate-180' : ''
                            }`}
                          />
                        </button>

                        {previewDropdownOpen && (
                          <div className="absolute z-30 mt-1.5 w-full rounded-xl bg-slate-950 border border-slate-700 shadow-2xl overflow-hidden divide-y divide-slate-800/80">
                            {Object.entries(PLAT_META).map(([platId, info]) => {
                              const PlatIcon = info.icon;
                              const isActive = previewPlatform === platId;
                              return (
                                <button
                                  key={platId}
                                  type="button"
                                  onClick={() => {
                                    setPreviewPlatform(platId);
                                    setPreviewDropdownOpen(false);
                                  }}
                                  className={`w-full px-3.5 py-2.5 text-xs flex items-center justify-between transition ${
                                    isActive
                                      ? 'bg-indigo-600/20 text-white font-bold'
                                      : 'text-slate-300 hover:bg-slate-900 font-semibold'
                                  }`}
                                >
                                  <span className="flex items-center space-x-2">
                                    <PlatIcon className={`w-4 h-4 ${info.color}`} />
                                    <span>{info.label}</span>
                                  </span>
                                  {isActive && <Check className="w-3.5 h-3.5 text-indigo-400" />}
                                </button>
                              );
                            })}
                          </div>
                        )}
                      </>
                    );
                  })()}
                </div>

                {/* 3rd: Vertical Frame Color Swatch Stack */}
                <div
                  className="inline-flex sm:flex flex-row sm:flex-col items-center sm:items-start gap-2.5 p-3 rounded-2xl bg-slate-950 border border-slate-800"
                  title="Select iPhone frame finish"
                >
                  {Object.entries(FRAME_SWATCH).map(([colorKey, hex]) => {
                    const isSelected = frameColor === colorKey;
                    const labelMap = {
                      graphite: 'Graphite',
                      silver: 'Silver',
                      gold: 'Desert Gold',
                      blue: 'Pacific Blue'
                    };
                    return (
                      <button
                        key={colorKey}
                        type="button"
                        onClick={() => setFrameColor(colorKey)}
                        aria-label={`Select ${labelMap[colorKey] || colorKey} frame`}
                        className={`flex items-center space-x-2.5 px-2 py-1 rounded-xl w-full transition ${
                          isSelected ? 'bg-slate-800/90 text-white' : 'text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        <span
                          className={`w-5 h-5 rounded-full border shrink-0 transition-transform ${
                            isSelected ? 'scale-110 border-white ring-2 ring-indigo-500/50' : 'border-slate-700'
                          }`}
                          style={{ backgroundColor: hex }}
                        />
                        <span className="hidden sm:inline text-[11px] font-semibold">
                          {labelMap[colorKey] || colorKey}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {activeViewedPost && (
                  <button
                    type="button"
                    onClick={() => setViewedPost(null)}
                    className="w-full px-3 py-2 rounded-xl bg-indigo-600/20 hover:bg-indigo-600/30 border border-indigo-500/40 text-[11px] font-bold text-indigo-200 flex items-center justify-between transition"
                  >
                    <span className="truncate">Viewing Selected Post</span>
                    <X className="w-3.5 h-3.5 shrink-0 ml-1" />
                  </button>
                )}
              </div>

              {/* Right Center: iPhone 17 Pro Max Hardware Mockup */}
              <div className="flex-1 flex justify-center w-full">
                <IPhone17ProMax
                  batteryLevel={94}
                  dynamicIslandSize={dynamicIslandSize}
                  frameColor={frameColor}
                  onDynamicIslandTap={cycleDynamicIsland}
                  signalStrength={3}
                  time={bdNowClock}
                >
                  {previewPlatform === 'instagram' && (
                    <div className="flex flex-1 flex-col bg-white text-slate-900">
                      {/* Instagram Top Bar */}
                      <div className="flex items-center justify-between border-b border-slate-100 px-3.5 py-2">
                        <span className="font-serif text-[16px] font-bold italic tracking-tight text-slate-900">
                          Instagram
                        </span>
                        <div className="flex items-center space-x-3 text-slate-800">
                          <Heart className="h-4 w-4" />
                          <MessageCircle className="h-4 w-4" />
                        </div>
                      </div>

                      {/* Instagram Author Header */}
                      <div className="flex items-center justify-between px-3 py-2">
                        <div className="flex items-center space-x-2">
                          <div className="h-7 w-7 rounded-full bg-gradient-to-tr from-amber-400 via-pink-500 to-purple-600 p-[1.5px]">
                            <div className="flex h-full w-full items-center justify-center rounded-full bg-white text-[10px] font-black text-pink-600">
                              {igHandle.slice(0, 1).toUpperCase()}
                            </div>
                          </div>
                          <div className="leading-tight">
                            <div className="flex items-center space-x-1">
                              <span className="text-[11px] font-bold text-slate-900">{igHandle}</span>
                              <BadgeCheck className="h-3 w-3 text-sky-500" />
                            </div>
                          </div>
                        </div>
                        <MoreHorizontal className="h-4 w-4 text-slate-600" />
                      </div>

                      {/* Instagram Square Media */}
                      <div className="relative aspect-square w-full bg-slate-100 flex items-center justify-center overflow-hidden">
                        {activePreviewImg ? (
                          <img
                            src={activePreviewImg}
                            alt="Instagram post preview"
                            referrerPolicy="no-referrer"
                            onError={() => {
                              setPreviewImgIdx((prev) => prev + 1);
                            }}
                            className="h-full w-full object-cover"
                          />
                        ) : null}
                      </div>

                      {/* Instagram Action Row */}
                      <div className="flex items-center justify-between px-3 py-2 text-slate-900">
                        <div className="flex items-center space-x-3">
                          <Heart className="h-[18px] w-[18px] text-rose-500 fill-rose-500" />
                          <MessageCircle className="h-[18px] w-[18px]" />
                          <Send className="h-[18px] w-[18px]" />
                        </div>
                        <Bookmark className="h-[18px] w-[18px]" />
                      </div>

                      {/* Instagram Likes + Caption */}
                      <div className="space-y-1 px-3 pb-4 text-[11px] leading-snug">
                        <p className="font-bold text-slate-900">1,284 likes</p>
                        <p className="text-slate-800 whitespace-pre-wrap break-words">
                          <span className="mr-1.5 font-bold text-slate-900">{igHandle}</span>
                          {renderCaptionHashtags(previewPost.caption, 'text-sky-600')}
                        </p>
                        <p className="pt-1 text-[9px] font-medium uppercase tracking-wide text-slate-400">
                          {previewPost.scheduledAt ? formatBdUiDisplay(previewPost.scheduledAt) : 'Just now'}
                        </p>
                      </div>
                    </div>
                  )}

                  {previewPlatform === 'facebook' && (
                    <div className="flex flex-1 flex-col bg-slate-100 text-slate-900">
                      {/* Facebook Top Bar */}
                      <div className="flex items-center justify-between bg-white px-3.5 py-2 border-b border-slate-200">
                        <span className="text-[16px] font-extrabold tracking-tight text-[#1877F2]">
                          facebook
                        </span>
                        <div className="flex items-center space-x-2">
                          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-slate-100 text-slate-700">
                            <Plus className="h-3.5 w-3.5" />
                          </span>
                          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-slate-100 text-slate-700">
                            <MessageCircle className="h-3.5 w-3.5" />
                          </span>
                        </div>
                      </div>

                      {/* Facebook Post Card */}
                      <div className="mt-1.5 bg-white pb-2 shadow-xs">
                        {/* Author Header */}
                        <div className="flex items-center justify-between px-3 pt-2.5 pb-1.5">
                          <div className="flex items-center space-x-2">
                            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[#1877F2] text-xs font-black text-white">
                              {fbPageTitle.slice(0, 1).toUpperCase()}
                            </div>
                            <div>
                              <div className="flex items-center space-x-1">
                                <span className="text-[11px] font-bold text-slate-900">{fbPageTitle}</span>
                                <BadgeCheck className="h-3 w-3 text-[#1877F2]" />
                              </div>
                              <div className="flex items-center space-x-1 text-[9px] text-slate-500">
                                <span>
                                  {previewPost.scheduledAt ? formatBdUiDisplay(previewPost.scheduledAt) : 'Just now'}
                                </span>
                                <span>•</span>
                                <Globe className="h-2.5 w-2.5" />
                              </div>
                            </div>
                          </div>
                          <MoreHorizontal className="h-4 w-4 text-slate-500" />
                        </div>

                        {/* Facebook Caption Above Media */}
                        <div className="px-3 pb-2 text-[11px] leading-relaxed">
                          <p className="text-slate-800 whitespace-pre-wrap break-words">
                            {renderCaptionHashtags(previewPost.caption, 'text-[#1877F2]')}
                          </p>
                        </div>

                        {/* Facebook Edge-to-Edge Media */}
                        {activePreviewImg ? (
                          <div className="w-full max-h-[260px] bg-slate-100 overflow-hidden">
                            <img
                              src={activePreviewImg}
                              alt="Facebook post preview"
                              referrerPolicy="no-referrer"
                              onError={() => {
                                setPreviewImgIdx((prev) => prev + 1);
                              }}
                              className="w-full max-h-[260px] object-cover"
                            />
                          </div>
                        ) : null}

                        {/* Facebook Reaction Counts */}
                        <div className="flex items-center justify-between border-b border-slate-100 px-3 py-2 text-[10px] text-slate-500">
                          <div className="flex items-center space-x-1">
                            <span className="inline-flex h-4 w-4 items-center justify-center rounded-full bg-[#1877F2] text-white text-[8px]">
                              👍
                            </span>
                            <span className="inline-flex h-4 w-4 items-center justify-center rounded-full bg-rose-500 text-white text-[8px] -ml-1.5">
                              ❤️
                            </span>
                            <span className="pl-0.5 font-medium">248</span>
                          </div>
                          <span>18 comments • 9 shares</span>
                        </div>

                        {/* Facebook Action Buttons */}
                        <div className="grid grid-cols-3 pt-1.5 text-[10px] font-semibold text-slate-600">
                          <div className="flex items-center justify-center space-x-1 py-1">
                            <ThumbsUp className="h-3.5 w-3.5 text-[#1877F2]" />
                            <span className="text-[#1877F2]">Like</span>
                          </div>
                          <div className="flex items-center justify-center space-x-1 py-1">
                            <MessageCircle className="h-3.5 w-3.5" />
                            <span>Comment</span>
                          </div>
                          <div className="flex items-center justify-center space-x-1 py-1">
                            <Share2 className="h-3.5 w-3.5" />
                            <span>Share</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  {previewPlatform === 'linkedin' && (
                    <div className="flex flex-1 flex-col bg-[#F3F2EF] text-slate-900">
                      {/* LinkedIn Mobile Header */}
                      <div className="flex items-center space-x-2 bg-white px-3 py-2 border-b border-slate-200">
                        <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#0A66C2] text-[10px] font-bold text-white">
                          {liCompanyName.slice(0, 1).toUpperCase()}
                        </div>
                        <div className="flex-1 rounded bg-[#EDF3F8] px-2.5 py-1 text-[10px] font-medium text-slate-500">
                          Search LinkedIn
                        </div>
                        <MessageCircle className="h-4 w-4 text-slate-600" />
                      </div>

                      {/* LinkedIn Feed Card */}
                      <div className="mt-1.5 bg-white pb-2 shadow-xs">
                        <div className="flex items-start justify-between px-3 pt-2.5 pb-1.5">
                          <div className="flex items-center space-x-2">
                            <div className="flex h-8 w-8 items-center justify-center rounded-md bg-gradient-to-br from-[#0A66C2] to-sky-700 text-xs font-black text-white">
                              {liCompanyName.slice(0, 1).toUpperCase()}
                            </div>
                            <div>
                              <p className="text-[11px] font-bold text-slate-900 leading-tight">{liCompanyName}</p>
                              <p className="text-[9px] text-slate-500">1,420 followers</p>
                              <div className="flex items-center space-x-1 text-[9px] text-slate-500">
                                <span>
                                  {previewPost.scheduledAt ? formatBdUiDisplay(previewPost.scheduledAt) : '1m'}
                                </span>
                                <span>•</span>
                                <Globe className="h-2.5 w-2.5" />
                              </div>
                            </div>
                          </div>
                          <span className="text-[10px] font-bold text-[#0A66C2]">+ Follow</span>
                        </div>

                        {/* LinkedIn Caption Body */}
                        <div className="px-3 pb-2 text-[11px] leading-relaxed">
                          <p className="text-slate-800 whitespace-pre-wrap break-words">
                            {renderCaptionHashtags(previewPost.caption, 'text-[#0A66C2]')}
                          </p>
                        </div>

                        {/* LinkedIn Media Container */}
                        {activePreviewImg ? (
                          <div className="w-full max-h-[245px] bg-slate-100 border-y border-slate-200 overflow-hidden">
                            <img
                              src={activePreviewImg}
                              alt="LinkedIn post preview"
                              referrerPolicy="no-referrer"
                              onError={() => {
                                setPreviewImgIdx((prev) => prev + 1);
                              }}
                              className="w-full max-h-[245px] object-cover"
                            />
                          </div>
                        ) : null}

                        {/* LinkedIn Reactions */}
                        <div className="flex items-center justify-between border-b border-slate-100 px-3 py-1.5 text-[9px] text-slate-500">
                          <span>👍 👏 💡 194</span>
                          <span>12 comments • 4 reposts</span>
                        </div>

                        {/* LinkedIn Bottom Action Bar */}
                        <div className="grid grid-cols-4 pt-1.5 text-[9px] font-semibold text-slate-600">
                          <div className="flex flex-col items-center space-y-0.5 py-0.5">
                            <ThumbsUp className="h-3.5 w-3.5" />
                            <span>Like</span>
                          </div>
                          <div className="flex flex-col items-center space-y-0.5 py-0.5">
                            <MessageCircle className="h-3.5 w-3.5" />
                            <span>Comment</span>
                          </div>
                          <div className="flex flex-col items-center space-y-0.5 py-0.5">
                            <Repeat2 className="h-3.5 w-3.5" />
                            <span>Repost</span>
                          </div>
                          <div className="flex flex-col items-center space-y-0.5 py-0.5">
                            <Send className="h-3.5 w-3.5" />
                            <span>Send</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                </IPhone17ProMax>
              </div>
            </div>
          </div>
        </div>

      {/* Scheduled & Published Posts Paginated Pop-Up Modal */}
      {postsModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs"
          onClick={() => setPostsModalOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Scheduled and Published Posts"
        >
          <div
            className="w-full max-w-3xl rounded-2xl bg-slate-900 border border-slate-700/80 shadow-2xl overflow-hidden flex flex-col max-h-[85vh]"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between bg-slate-900/95 shrink-0">
              <div className="flex items-center space-x-2.5">
                <CalendarClock className="w-5 h-5 text-indigo-400" />
                <div>
                  <h3 className="text-sm font-bold text-white">
                    Scheduled &amp; Published Posts ({posts.length})
                  </h3>
                  <p className="text-[11px] text-slate-400">
                    {googleSheetLink ? 'Connected to Google Sheet' : 'Local Queue Active'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setPostsModalOpen(false)}
                className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition"
                aria-label="Close modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Scrollable Body (max 10 per page) */}
            <div className="flex-1 overflow-y-auto divide-y divide-slate-800">
              {posts.length === 0 ? (
                <div className="p-12 text-center space-y-2">
                  <CalendarClock className="w-10 h-10 text-slate-600 mx-auto" />
                  <p className="text-sm font-bold text-slate-300">No Scheduled Posts Yet</p>
                  <p className="text-xs text-slate-500 max-w-sm mx-auto">
                    Upload a photo from your PC, write your caption, and schedule or publish directly.
                  </p>
                </div>
              ) : (
                paginatedPosts.map((post) => (
                  <div key={post.id} className="p-4 sm:p-5 space-y-3 hover:bg-slate-800/30 transition">
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                      <div className="space-y-1 min-w-0 flex-1">
                        <div className="flex items-center space-x-2">
                          <h4 className="text-sm font-bold text-white truncate">{post.title}</h4>
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold shrink-0 ${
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
                        <button
                          type="button"
                          onClick={() => handleViewPostInPreview(post)}
                          className="inline-flex items-center space-x-1 px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-indigo-600/30 text-indigo-300 border border-slate-700 hover:border-indigo-500/40 text-[11px] font-bold transition"
                          title="View post inside Preview panel"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>View</span>
                        </button>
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
                        Schedule: {post.scheduledAt ? formatBdUiDisplay(post.scheduledAt) : 'Immediate'}
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Modal Pagination Footer (10 per page) */}
            {posts.length > 0 && (
              <div className="px-6 py-3.5 border-t border-slate-800 bg-slate-950/70 flex flex-wrap items-center justify-between gap-3 shrink-0">
                <span className="text-[11px] text-slate-400">
                  Showing {(postsPage - 1) * POSTS_PER_PAGE + 1} to {Math.min(postsPage * POSTS_PER_PAGE, posts.length)} of {posts.length} posts
                </span>

                <div className="flex items-center space-x-1.5">
                  <button
                    type="button"
                    disabled={postsPage <= 1}
                    onClick={() => setPostsPage((p) => Math.max(1, p - 1))}
                    className="inline-flex items-center space-x-1 px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs font-semibold text-slate-200 hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed transition"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                    <span>Prev</span>
                  </button>

                  {Array.from({ length: totalPostPages }, (_, i) => i + 1).map((pageNum) => (
                    <button
                      key={pageNum}
                      type="button"
                      onClick={() => setPostsPage(pageNum)}
                      className={`w-7 h-7 rounded-lg text-xs font-bold transition ${
                        postsPage === pageNum
                          ? 'bg-indigo-600 text-white shadow shadow-indigo-600/30'
                          : 'bg-slate-900 border border-slate-800 text-slate-400 hover:text-white'
                      }`}
                    >
                      {pageNum}
                    </button>
                  ))}

                  <button
                    type="button"
                    disabled={postsPage >= totalPostPages}
                    onClick={() => setPostsPage((p) => Math.min(totalPostPages, p + 1))}
                    className="inline-flex items-center space-x-1 px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs font-semibold text-slate-200 hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed transition"
                  >
                    <span>Next</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
