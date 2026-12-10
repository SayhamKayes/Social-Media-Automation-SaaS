import React, { useEffect, useState } from 'react';
import { KeyRound, Sliders, PlayCircle, X, Share2, Check, Video } from 'lucide-react';
import { DEFAULT_LANDING_CONFIG } from '../../lib/landingContent';

const STEP_ICONS = {
  key: <KeyRound className="w-6 h-6 text-indigo-600 dark:text-indigo-400" />,
  sliders: <Sliders className="w-6 h-6 text-violet-600 dark:text-violet-400" />,
  play: <PlayCircle className="w-6 h-6 text-emerald-600 dark:text-emerald-400" />
};

function resolveVideoSource(rawUrl = '') {
  const url = String(rawUrl || '').trim();
  if (!url) return null;

  // Direct HTML5 video files
  if (/\.(mp4|webm|ogg)(\?.*)?$/i.test(url)) {
    return { kind: 'video', src: url };
  }

  // YouTube watch / short / share / embed links
  const ytMatch = url.match(
    /(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([A-Za-z0-9_-]{6,})/i
  );
  if (ytMatch && ytMatch[1]) {
    return {
      kind: 'iframe',
      src: `https://www.youtube.com/embed/${ytMatch[1]}?autoplay=1&rel=0&modestbranding=1`
    };
  }

  // Vimeo links
  const vimeoMatch = url.match(/vimeo\.com\/(?:video\/)?(\d+)/i);
  if (vimeoMatch && vimeoMatch[1]) {
    return {
      kind: 'iframe',
      src: `https://player.vimeo.com/video/${vimeoMatch[1]}?autoplay=1`
    };
  }

  // Google Drive shared video links
  const driveMatch = url.match(/drive\.google\.com\/file\/d\/([A-Za-z0-9_-]+)/i);
  if (driveMatch && driveMatch[1]) {
    return {
      kind: 'iframe',
      src: `https://drive.google.com/file/d/${driveMatch[1]}/preview`
    };
  }

  if (/^https?:\/\//i.test(url)) {
    return { kind: 'iframe', src: url };
  }

  return null;
}

export default function HowItWorks({ howConfig = DEFAULT_LANDING_CONFIG.howItWorks }) {
  const h = { ...DEFAULT_LANDING_CONFIG.howItWorks, ...(howConfig || {}) };
  const steps = Array.isArray(h.steps) && h.steps.length > 0 ? h.steps : DEFAULT_LANDING_CONFIG.howItWorks.steps;
  const liveLabel = h.liveSetupLabel || 'Live Setup';
  const resolvedVideo = resolveVideoSource(h.liveSetupVideoUrl);

  const [videoOpen, setVideoOpen] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  useEffect(() => {
    const checkHash = () => {
      if (window.location.hash.toLowerCase() === '#live') {
        const sectionEl = document.getElementById('how-it-works');
        if (sectionEl) {
          sectionEl.scrollIntoView({ behavior: 'smooth' });
        }
        setVideoOpen(true);
      }
    };

    checkHash();
    window.addEventListener('hashchange', checkHash);
    return () => window.removeEventListener('hashchange', checkHash);
  }, []);

  useEffect(() => {
    if (!videoOpen) return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        handleCloseLiveVideo();
      }
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [videoOpen]);

  const handleOpenLiveVideo = (e) => {
    if (e) e.preventDefault();
    if (window.location.hash.toLowerCase() !== '#live') {
      window.history.replaceState(null, '', '#live');
    }
    setVideoOpen(true);
  };

  const handleCloseLiveVideo = () => {
    setVideoOpen(false);
    setCopiedLink(false);
    if (window.location.hash.toLowerCase() === '#live') {
      window.history.replaceState(null, '', window.location.pathname + window.location.search);
    }
  };

  const handleCopyShareLink = async () => {
    const shareUrl = `${window.location.origin}${window.location.pathname}#live`;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2500);
    } catch {
      /* ignore clipboard fallback */
    }
  };

  return (
    <section id="how-it-works" className="py-14 sm:py-24 bg-[#eef2f9] dark:bg-[#070D1F] border-t border-slate-200 dark:border-white/5">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-3xl mx-auto mb-10 sm:mb-16">
          <h2 className="text-xs sm:text-sm font-semibold tracking-wider uppercase text-indigo-600 dark:text-indigo-400">{h.eyebrow}</h2>
          <p className="mt-3 text-2xl sm:text-4xl font-extrabold text-slate-900 dark:text-white tracking-tight">
            {h.title}
          </p>
          <p className="mt-3 sm:mt-4 text-slate-600 dark:text-slate-400 text-sm sm:text-lg">
            {h.subtitle}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 sm:gap-8 relative">
          {steps.map((item, idx) => (
            <div key={idx} className="relative p-6 sm:p-8 rounded-2xl bg-white dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 shadow-sm dark:shadow-none">
              <span className="text-4xl sm:text-5xl font-black text-slate-200 dark:text-slate-800 absolute top-5 right-5 sm:top-6 sm:right-6 select-none">
                {item.step || `0${idx + 1}`}
              </span>
              <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center mb-5 sm:mb-6">
                {STEP_ICONS[item.iconKey] || Object.values(STEP_ICONS)[idx % 3]}
              </div>
              <h3 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white mb-2.5 sm:mb-3 pr-10">{item.title}</h3>
              <p className="text-slate-600 dark:text-slate-400 text-sm leading-relaxed">{item.description}</p>
            </div>
          ))}
        </div>

        {/* Shareable Live Setup Button (#live) */}
        <div id="live" className="mt-10 sm:mt-14 flex justify-center scroll-mt-24">
          <a
            href="#live"
            onClick={handleOpenLiveVideo}
            className="group inline-flex items-center space-x-3 px-7 sm:px-9 py-3.5 sm:py-4 rounded-2xl bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 text-white font-bold text-sm sm:text-base shadow-xl shadow-indigo-600/30 transition-all duration-300 hover:scale-[1.02] active:scale-[0.98]"
          >
            <span className="relative flex h-2.5 w-2.5 shrink-0">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-300 opacity-75" />
              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-400" />
            </span>
            <PlayCircle className="w-5 h-5 shrink-0" />
            <span>{liveLabel}</span>
          </a>
        </div>
      </div>

      {/* Fullscreen Blurred Live Setup Video Popup */}
      {videoOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Live Setup Video Walkthrough"
          onClick={handleCloseLiveVideo}
          className="preserve-dark fixed inset-0 z-[90] h-[100dvh] w-full bg-slate-950/92 backdrop-blur-2xl flex flex-col items-center justify-center p-3 sm:p-6 md:p-10 animate-fade-in"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-5xl flex flex-col gap-3 sm:gap-4"
          >
            {/* Modal Header: Live Title + Copy #live Share Link + Close Button */}
            <div className="flex items-center justify-between gap-3 px-1">
              <div className="flex items-center space-x-2.5 min-w-0">
                <span className="relative flex h-2.5 w-2.5 shrink-0">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                  <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-400" />
                </span>
                <h3 className="text-sm sm:text-lg font-bold text-white tracking-tight truncate">
                  SKzBOT {liveLabel} Walkthrough
                </h3>
              </div>

              <div className="flex items-center space-x-2 shrink-0">
                <button
                  type="button"
                  onClick={handleCopyShareLink}
                  className="inline-flex items-center space-x-1.5 px-3 sm:px-4 py-2 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 text-white text-xs font-semibold transition"
                  title="Copy shareable #live link"
                >
                  {copiedLink ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                      <span>Copied #live</span>
                    </>
                  ) : (
                    <>
                      <Share2 className="w-3.5 h-3.5 text-indigo-300" />
                      <span className="hidden sm:inline">Copy Share Link</span>
                      <span className="sm:hidden">Share</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={handleCloseLiveVideo}
                  aria-label="Close live setup video"
                  className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-white/10 hover:bg-rose-500/80 border border-white/20 text-white flex items-center justify-center transition"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Responsive 16:9 Fullscreen Video Player Frame */}
            <div className="relative w-full aspect-video max-h-[78dvh] rounded-2xl sm:rounded-3xl overflow-hidden bg-black border border-white/15 shadow-[0_25px_90px_rgba(0,0,0,0.85)]">
              {resolvedVideo?.kind === 'video' ? (
                <video
                  src={resolvedVideo.src}
                  controls
                  autoPlay
                  playsInline
                  className="w-full h-full object-contain bg-black"
                />
              ) : resolvedVideo?.kind === 'iframe' ? (
                <iframe
                  src={resolvedVideo.src}
                  title="SKzBOT Live Setup Walkthrough"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
                  allowFullScreen
                  className="w-full h-full border-0"
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center text-center p-6 sm:p-10 bg-gradient-to-br from-slate-900 via-[#0a1024] to-indigo-950/80 space-y-4">
                  <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-indigo-600/25 border border-indigo-400/40 flex items-center justify-center shadow-xl shadow-indigo-600/25">
                    <Video className="w-8 h-8 sm:w-10 sm:h-10 text-indigo-300" />
                  </div>
                  <div className="max-w-md space-y-2">
                    <h4 className="text-lg sm:text-2xl font-extrabold text-white tracking-tight">
                      Live Setup Video Ready
                    </h4>
                    <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                      Add your YouTube, Google Drive, Vimeo, or MP4 walkthrough link in{' '}
                      <span className="text-indigo-300 font-semibold">
                        Master Admin → Landing Page CMS → How It Works
                      </span>{' '}
                      and it will play here in fullscreen.
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

