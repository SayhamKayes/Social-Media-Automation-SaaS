import React, { useEffect, useMemo, useState } from 'react';
import {
  Bot,
  CalendarClock,
  Check,
  Database,
  Facebook,
  FileSpreadsheet,
  GitBranch,
  History,
  Instagram,
  Layers,
  Linkedin,
  MailCheck,
  MessageSquareText,
  Pause,
  Play,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Webhook,
  Zap,
} from 'lucide-react';

const CANVAS_W = 960;
const CANVAS_H = 380;
const SQ_HALF = 34;
const AGENT_W = 168;
const AGENT_H = 72;
const SUB_R = 26;

const WORKFLOW_DEFS = {
  chatbot: {
    id: 'chatbot',
    tabLabel: 'AI Chatbot',
    flowTitle: 'Omnichannel (FB • IG • WhatsApp)',
    flowSubtitle: 'Memory & Sheet Tools • Live Sync',
    nodes: [
      {
        id: 'webhook',
        kind: 'trigger',
        stage: 0,
        cx: 76,
        cy: 112,
        title: 'Message Webhook',
        subtitle: 'FB, IG & WhatsApp',
        accent: 'amber',
        icon: Webhook,
        summary: 'Receives live customer messages and comments from Facebook, Instagram, and WhatsApp.',
      },
      {
        id: 'config',
        kind: 'square',
        stage: 1,
        cx: 238,
        cy: 112,
        title: 'Business Config',
        subtitle: 'Prompt & Tone',
        accent: 'sky',
        icon: ShieldCheck,
        summary: 'Loads your business profile, brand tone, and active AI rules automatically.',
      },
      {
        id: 'agent',
        kind: 'agent',
        stage: 2,
        cx: 454,
        cy: 112,
        title: 'AI Agent',
        subtitle: 'Tools & Memory',
        accent: 'violet',
        icon: Bot,
        subPorts: ['Model', 'Memory', 'Products', 'Orders'],
        summary: 'Reasons over customer messages using Gemini AI, conversation memory, and live Google Sheets.',
      },
      {
        id: 'model',
        kind: 'subnode',
        stage: 2,
        cx: 324,
        cy: 276,
        title: 'Gemini Model',
        subtitle: 'Chat Engine',
        accent: 'blue',
        icon: Sparkles,
        summary: 'Generates natural Bangla and English sales replies tailored to each customer query.',
      },
      {
        id: 'memory',
        kind: 'subnode',
        stage: 2,
        cx: 410,
        cy: 276,
        title: 'Chat Memory',
        subtitle: 'Context Window',
        accent: 'indigo',
        icon: History,
        summary: 'Remembers previous messages in the conversation so follow-up replies stay accurate.',
      },
      {
        id: 'products',
        kind: 'subnode',
        stage: 2,
        cx: 496,
        cy: 276,
        title: 'Products Sheet',
        subtitle: 'Price & Stock',
        accent: 'emerald',
        icon: FileSpreadsheet,
        summary: 'Reads live product prices, stock counts, and FAQ answers straight from your Google Sheet.',
      },
      {
        id: 'ordersTool',
        kind: 'subnode',
        stage: 2,
        cx: 582,
        cy: 276,
        title: 'Orders Tool',
        subtitle: 'Order Capture',
        accent: 'teal',
        icon: Database,
        summary: 'Extracts confirmed customer name, phone, and address when an order is ready.',
      },
      {
        id: 'replyRouter',
        kind: 'square',
        stage: 3,
        cx: 696,
        cy: 66,
        title: 'Send DM Reply',
        subtitle: 'Instant Delivery',
        accent: 'sky',
        icon: MessageSquareText,
        summary: 'Sends the finalized answer back to the customer across Messenger, IG DM, or WhatsApp.',
      },
      {
        id: 'saveOrder',
        kind: 'square',
        stage: 3,
        cx: 696,
        cy: 196,
        title: 'Save New Order',
        subtitle: 'Leads & Sheet Sync',
        accent: 'emerald',
        icon: Database,
        summary: 'Writes confirmed order details into your Orders & Leads dashboard and Google Sheet.',
      },
      {
        id: 'notify',
        kind: 'square',
        stage: 4,
        cx: 874,
        cy: 131,
        title: 'Track & Notify',
        subtitle: 'Quota & Email Alert',
        accent: 'teal',
        icon: MailCheck,
        summary: 'Updates usage counters and notifies your team when a new order arrives.',
      },
    ],
    edges: [
      { id: 'c-1', type: 'main', from: 'webhook', to: 'config', activeAtStage: 1 },
      { id: 'c-2', type: 'main', from: 'config', to: 'agent', activeAtStage: 2 },
      { id: 'c-s0', type: 'sub', from: 'agent', portIdx: 0, to: 'model', activeAtStage: 2 },
      { id: 'c-s1', type: 'sub', from: 'agent', portIdx: 1, to: 'memory', activeAtStage: 2 },
      { id: 'c-s2', type: 'sub', from: 'agent', portIdx: 2, to: 'products', activeAtStage: 2 },
      { id: 'c-s3', type: 'sub', from: 'agent', portIdx: 3, to: 'ordersTool', activeAtStage: 2 },
      { id: 'c-3', type: 'main', from: 'agent', to: 'replyRouter', activeAtStage: 3 },
      { id: 'c-4', type: 'main', from: 'agent', to: 'saveOrder', activeAtStage: 3 },
      { id: 'c-5', type: 'main', from: 'replyRouter', to: 'notify', activeAtStage: 4 },
      { id: 'c-6', type: 'main', from: 'saveOrder', to: 'notify', activeAtStage: 4 },
    ],
  },
  autopost: {
    id: 'autopost',
    tabLabel: 'Auto-Post & Schedule',
    flowTitle: 'Multi-Platform Auto-Posting & Scheduler',
    flowSubtitle: 'Dual Triggers with Channel Branching',
    nodes: [
      {
        id: 'cronTrigger',
        kind: 'trigger',
        stage: 0,
        cx: 74,
        cy: 96,
        title: 'Schedule Cron',
        subtitle: 'BD Time Trigger',
        accent: 'amber',
        icon: CalendarClock,
        summary: 'Wakes up automatically whenever a scheduled post reaches its Bangladesh publish time.',
      },
      {
        id: 'manualWebhook',
        kind: 'trigger',
        stage: 0,
        cx: 74,
        cy: 256,
        title: 'Publish Webhook',
        subtitle: 'Instant & Drive',
        accent: 'amber',
        icon: Zap,
        summary: 'Triggers immediately when you click Publish or upload fresh media from your portal.',
      },
      {
        id: 'sheetQueue',
        kind: 'square',
        stage: 1,
        cx: 238,
        cy: 96,
        title: 'Content Sheet',
        subtitle: 'Queued Campaigns',
        accent: 'emerald',
        icon: FileSpreadsheet,
        summary: 'Reads scheduled captions, media links, and target platforms from your synced Google Sheet.',
      },
      {
        id: 'quotaCheck',
        kind: 'square',
        stage: 1,
        cx: 238,
        cy: 256,
        title: 'Plan & Quota',
        subtitle: 'Verify Channels',
        accent: 'indigo',
        icon: ShieldCheck,
        summary: 'Checks your active subscription tier and verifies connected page permissions.',
      },
      {
        id: 'channelRouter',
        kind: 'square',
        stage: 2,
        cx: 404,
        cy: 176,
        title: 'Channel Router',
        subtitle: 'Multi-Branch Switch',
        accent: 'violet',
        icon: GitBranch,
        summary: 'Routes the post payload simultaneously to every selected social media platform.',
      },
      {
        id: 'fbPost',
        kind: 'square',
        stage: 3,
        cx: 646,
        cy: 58,
        title: 'Facebook Page',
        subtitle: 'Photo or Text',
        accent: 'blue',
        icon: Facebook,
        summary: 'Publishes photos, videos, or text updates straight to your Facebook Page.',
      },
      {
        id: 'igContainer',
        kind: 'square',
        stage: 3,
        cx: 568,
        cy: 184,
        title: 'IG Container',
        subtitle: 'Prepare Media',
        accent: 'pink',
        icon: Layers,
        summary: 'Uploads and validates the media container with Instagram before publishing.',
      },
      {
        id: 'igPublish',
        kind: 'square',
        stage: 3,
        cx: 726,
        cy: 184,
        title: 'Instagram Post',
        subtitle: 'Feed & Reels',
        accent: 'pink',
        icon: Instagram,
        summary: 'Publishes the prepared Instagram post and caption to your Business account.',
      },
      {
        id: 'liPost',
        kind: 'square',
        stage: 3,
        cx: 646,
        cy: 304,
        title: 'LinkedIn Share',
        subtitle: 'Profile & Page',
        accent: 'sky',
        icon: Linkedin,
        summary: 'Shares the post directly to your LinkedIn personal profile or company page.',
      },
      {
        id: 'postSync',
        kind: 'square',
        stage: 4,
        cx: 882,
        cy: 184,
        title: 'Sheet & Email',
        subtitle: 'Mark Published',
        accent: 'teal',
        icon: MailCheck,
        summary: 'Marks the post as Published in history and sends an email confirmation report.',
      },
    ],
    edges: [
      { id: 'p-1', type: 'main', from: 'cronTrigger', to: 'sheetQueue', activeAtStage: 1 },
      { id: 'p-2', type: 'main', from: 'manualWebhook', to: 'quotaCheck', activeAtStage: 1 },
      { id: 'p-3', type: 'main', from: 'sheetQueue', to: 'channelRouter', activeAtStage: 2 },
      { id: 'p-4', type: 'main', from: 'quotaCheck', to: 'channelRouter', activeAtStage: 2 },
      { id: 'p-5', type: 'main', from: 'channelRouter', to: 'fbPost', activeAtStage: 3 },
      { id: 'p-6', type: 'main', from: 'channelRouter', to: 'igContainer', activeAtStage: 3 },
      { id: 'p-7', type: 'main', from: 'igContainer', to: 'igPublish', activeAtStage: 3 },
      { id: 'p-8', type: 'main', from: 'channelRouter', to: 'liPost', activeAtStage: 3 },
      { id: 'p-9', type: 'main', from: 'fbPost', to: 'postSync', activeAtStage: 4 },
      { id: 'p-10', type: 'main', from: 'igPublish', to: 'postSync', activeAtStage: 4 },
      { id: 'p-11', type: 'main', from: 'liPost', to: 'postSync', activeAtStage: 4 },
    ],
  },
};

const ACCENT_MAP = {
  amber: {
    icon: 'text-amber-400',
    activeBox: 'border-amber-400 bg-[#1a202c] shadow-[0_0_24px_rgba(251,191,36,0.28)] ring-4 ring-amber-400/20',
  },
  emerald: {
    icon: 'text-emerald-400',
    activeBox: 'border-emerald-400 bg-[#132224] shadow-[0_0_24px_rgba(52,211,153,0.28)] ring-4 ring-emerald-400/20',
  },
  violet: {
    icon: 'text-violet-400',
    activeBox: 'border-violet-400 bg-[#1b192e] shadow-[0_0_28px_rgba(167,139,250,0.3)] ring-4 ring-violet-400/20',
  },
  sky: {
    icon: 'text-sky-400',
    activeBox: 'border-sky-400 bg-[#14202e] shadow-[0_0_24px_rgba(56,189,248,0.28)] ring-4 ring-sky-400/20',
  },
  indigo: {
    icon: 'text-indigo-400',
    activeBox: 'border-indigo-400 bg-[#171b2e] shadow-[0_0_24px_rgba(129,140,248,0.28)] ring-4 ring-indigo-400/20',
  },
  blue: {
    icon: 'text-blue-400',
    activeBox: 'border-blue-400 bg-[#151e30] shadow-[0_0_24px_rgba(96,165,250,0.28)] ring-4 ring-blue-400/20',
  },
  pink: {
    icon: 'text-pink-400',
    activeBox: 'border-pink-400 bg-[#261626] shadow-[0_0_24px_rgba(244,114,182,0.28)] ring-4 ring-pink-400/20',
  },
  teal: {
    icon: 'text-teal-400',
    activeBox: 'border-teal-400 bg-[#122327] shadow-[0_0_24px_rgba(45,212,191,0.28)] ring-4 ring-teal-400/20',
  },
};

function getRightPort(node) {
  if (node.kind === 'agent') return { x: node.cx + AGENT_W / 2, y: node.cy };
  return { x: node.cx + SQ_HALF, y: node.cy };
}

function getLeftPort(node) {
  if (node.kind === 'agent') return { x: node.cx - AGENT_W / 2, y: node.cy };
  return { x: node.cx - SQ_HALF, y: node.cy };
}

function getAgentSubPort(agentNode, portIdx) {
  const offsets = [-54, -18, 18, 54];
  return {
    x: agentNode.cx + (offsets[portIdx] || 0),
    y: agentNode.cy + AGENT_H / 2,
  };
}

function buildMainBezier(fromNode, toNode) {
  const p1 = getRightPort(fromNode);
  const p2 = getLeftPort(toNode);
  const cp = Math.max(38, Math.abs(p2.x - p1.x) * 0.48);
  return `M ${p1.x} ${p1.y} C ${p1.x + cp} ${p1.y}, ${p2.x - cp} ${p2.y}, ${p2.x} ${p2.y}`;
}

function buildSubBezier(agentNode, portIdx, subNode) {
  const p1 = getAgentSubPort(agentNode, portIdx);
  const p2 = { x: subNode.cx, y: subNode.cy - SUB_R };
  const dy = Math.abs(p2.y - p1.y) * 0.55;
  return `M ${p1.x} ${p1.y} C ${p1.x} ${p1.y + dy}, ${p2.x} ${p2.y - dy}, ${p2.x} ${p2.y}`;
}

export function WorkflowShowcase() {
  const [activeTab, setActiveTab] = useState('chatbot');
  const [activeStage, setActiveStage] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [selectedNodeId, setSelectedNodeId] = useState(null);

  const flow = WORKFLOW_DEFS[activeTab];

  const nodeMap = useMemo(() => {
    const map = {};
    flow.nodes.forEach((n) => {
      map[n.id] = n;
    });
    return map;
  }, [flow]);

  useEffect(() => {
    if (!isPlaying) return undefined;
    const timer = setInterval(() => {
      setActiveStage((prev) => (prev + 1) % 5);
    }, 1850);
    return () => clearInterval(timer);
  }, [isPlaying, activeTab]);

  const handleTabChange = (tabId) => {
    setActiveTab(tabId);
    setActiveStage(0);
    setSelectedNodeId(null);
    setIsPlaying(true);
  };

  const handleNodeClick = (node) => {
    setSelectedNodeId(node.id);
    setActiveStage(node.stage);
    setIsPlaying(false);
  };

  const handleReplay = () => {
    setSelectedNodeId(null);
    setActiveStage(0);
    setIsPlaying(true);
  };

  const inspectedNode = useMemo(() => {
    if (selectedNodeId && nodeMap[selectedNodeId]) {
      return nodeMap[selectedNodeId];
    }
    return flow.nodes.find((n) => n.stage === activeStage) || flow.nodes[0];
  }, [flow, nodeMap, selectedNodeId, activeStage]);

  return (
    <section
      id="workflow-presentation"
      className="py-20 bg-[#060911] border-t border-white/5 relative overflow-hidden"
    >
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[780px] h-[340px] bg-violet-600/10 blur-[140px] rounded-full pointer-events-none" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        {/* Section Heading */}
        <div className="text-center max-w-3xl mx-auto mb-10">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-violet-500/10 border border-violet-500/25 text-violet-300 text-xs font-semibold mb-4">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            Live Automation Architecture
          </div>
          <h2 className="text-3xl md:text-4xl font-bold text-white tracking-tight">
            See How Your Workflows Run in Real Time
          </h2>
          <p className="text-slate-400 mt-3 text-base">
            Switch between your AI Chatbot and Auto-Posting pipelines below, or click any workflow node to inspect each step.
          </p>
        </div>

        {/* Workflow Switcher + Playback Controls */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 mb-5">
          <div className="inline-flex p-1.5 rounded-2xl bg-[#0e1422] border border-white/10 shadow-lg">
            {Object.values(WORKFLOW_DEFS).map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => handleTabChange(tab.id)}
                  className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all ${
                    active
                      ? 'bg-gradient-to-r from-violet-600 to-indigo-600 text-white shadow-lg shadow-violet-600/25'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {tab.tabLabel}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setIsPlaying((p) => !p)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#0e1422] hover:bg-white/10 border border-white/10 text-xs font-semibold text-slate-200 transition"
            >
              {isPlaying ? <Pause className="w-3.5 h-3.5 text-amber-400" /> : <Play className="w-3.5 h-3.5 text-emerald-400" />}
              {isPlaying ? 'Pause' : 'Play'}
            </button>
            <button
              type="button"
              onClick={handleReplay}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#0e1422] hover:bg-white/10 border border-white/10 text-xs font-semibold text-slate-200 transition"
            >
              <RotateCcw className="w-3.5 h-3.5 text-violet-400" />
              Replay
            </button>
          </div>
        </div>

        {/* n8n Style Canvas Card */}
        <div className="rounded-3xl bg-[#0a0f1a] border border-white/10 shadow-[0_24px_80px_rgba(0,0,0,0.6)] overflow-hidden">
          {/* Canvas Top Bar */}
          <div className="px-5 py-3.5 bg-[#0f1523] border-b border-white/10 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-[11px] font-semibold">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                Active
              </span>
              <span className="text-sm font-semibold text-white">{flow.flowTitle}</span>
            </div>
            <div className="text-xs text-slate-400 font-medium">
              {flow.flowSubtitle} • Step {activeStage + 1} of 5
            </div>
          </div>

          {/* Dotted n8n Workspace (Exact 960x380 1:1 Coordinate Plane) */}
          <div
            className="overflow-x-auto"
            style={{
              backgroundImage: 'radial-gradient(rgba(148,163,184,0.16) 1px, transparent 1px)',
              backgroundSize: '20px 20px',
            }}
          >
            <div
              className="relative mx-auto shrink-0"
              style={{ width: `${CANVAS_W}px`, height: `${CANVAS_H}px` }}
            >
              {/* Exact 1:1 Pixel-Aligned SVG Wires */}
              <svg
                width={CANVAS_W}
                height={CANVAS_H}
                viewBox={`0 0 ${CANVAS_W} ${CANVAS_H}`}
                className="absolute inset-0 pointer-events-none"
              >
                {flow.edges.map((edge) => {
                  const fromNode = nodeMap[edge.from];
                  const toNode = nodeMap[edge.to];
                  if (!fromNode || !toNode) return null;

                  const isSub = edge.type === 'sub';
                  const pathD = isSub
                    ? buildSubBezier(fromNode, edge.portIdx, toNode)
                    : buildMainBezier(fromNode, toNode);

                  const isPassed = activeStage >= edge.activeAtStage;
                  const isEdgeActive = activeStage === edge.activeAtStage;

                  const strokeColor = isEdgeActive
                    ? isSub
                      ? '#c084fc'
                      : '#a78bfa'
                    : isPassed
                    ? isSub
                      ? 'rgba(167,139,250,0.65)'
                      : '#34d399'
                    : isSub
                    ? 'rgba(148,163,184,0.32)'
                    : 'rgba(148,163,184,0.34)';

                  return (
                    <g key={edge.id}>
                      <path
                        d={pathD}
                        fill="none"
                        stroke={strokeColor}
                        strokeWidth={isEdgeActive ? 2.4 : 1.9}
                        strokeDasharray={isSub ? '5 4' : isPassed ? 'none' : '5 5'}
                        className="transition-colors duration-300"
                      />
                      {isEdgeActive && (
                        <circle r={isSub ? '3.5' : '4.5'} fill={isSub ? '#e9d5ff' : '#c4b5fd'}>
                          <animateMotion dur={isSub ? '1.2s' : '1.05s'} repeatCount="indefinite" path={pathD} />
                        </circle>
                      )}
                    </g>
                  );
                })}
              </svg>

              {/* Render Each n8n Node Shape Exactly at Its Port Coordinate */}
              {flow.nodes.map((node) => {
                const Icon = node.icon;
                const accent = ACCENT_MAP[node.accent] || ACCENT_MAP.violet;
                const isActive = activeStage === node.stage;
                const isDone = activeStage > node.stage;

                if (node.kind === 'agent') {
                  return (
                    <React.Fragment key={node.id}>
                      <button
                        type="button"
                        onClick={() => handleNodeClick(node)}
                        style={{
                          left: `${node.cx - AGENT_W / 2}px`,
                          top: `${node.cy - AGENT_H / 2}px`,
                          width: `${AGENT_W}px`,
                          height: `${AGENT_H}px`,
                        }}
                        className={`group absolute rounded-2xl border-2 px-3.5 flex items-center gap-3 text-left transition-all duration-300 focus:outline-none cursor-pointer ${
                          isActive
                            ? accent.activeBox
                            : isDone
                            ? 'bg-[#141c29] border-emerald-500/70 shadow-[0_0_18px_rgba(16,185,129,0.2)]'
                            : 'bg-[#171d2b] border-slate-600/80 hover:border-slate-400'
                        }`}
                      >
                        {/* Left Input Port */}
                        <span
                          className={`absolute -left-[6px] top-1/2 -translate-y-1/2 w-2.5 h-3.5 rounded-sm border ${
                            isActive || isDone ? 'bg-emerald-400 border-emerald-100' : 'bg-slate-600 border-slate-400'
                          }`}
                        />
                        {/* Right Output Port */}
                        <span
                          className={`absolute -right-[6px] top-1/2 -translate-y-1/2 w-2.5 h-2.5 rounded-full border ${
                            isActive
                              ? 'bg-violet-400 border-white shadow-[0_0_8px_rgba(167,139,250,0.9)]'
                              : isDone
                              ? 'bg-emerald-400 border-emerald-100'
                              : 'bg-slate-600 border-slate-400'
                          }`}
                        />

                        {/* Bottom Diamond Sub-Ports matching n8n LangChain Agent */}
                        {[-54, -18, 18, 54].map((offset, idx) => (
                          <span
                            key={offset}
                            style={{ left: `${AGENT_W / 2 + offset - 4}px` }}
                            className={`absolute -bottom-[5px] w-2 h-2 rotate-45 border ${
                              isActive
                                ? 'bg-violet-400 border-white'
                                : isDone
                                ? 'bg-violet-400/80 border-violet-200'
                                : 'bg-slate-700 border-slate-400'
                            }`}
                          >
                            {node.subPorts?.[idx] && (
                              <span className="sr-only">{node.subPorts[idx]}</span>
                            )}
                          </span>
                        ))}

                        <div className="w-10 h-10 rounded-xl bg-violet-500/15 border border-violet-400/30 flex items-center justify-center shrink-0">
                          <Icon className={`w-5 h-5 ${isActive || isDone ? accent.icon : 'text-slate-300'}`} />
                        </div>
                        <div className="min-w-0">
                          <div className="text-[12.5px] font-bold text-white leading-tight truncate">
                            {node.title}
                          </div>
                          <div className="text-[10.5px] text-slate-400 leading-tight mt-0.5 truncate">
                            {node.subtitle}
                          </div>
                        </div>

                        {isDone && (
                          <span className="absolute -top-2 -right-2 w-5 h-5 rounded-full bg-emerald-500 border-2 border-[#0a0f1a] flex items-center justify-center shadow">
                            <Check className="w-3 h-3 text-white stroke-[3]" />
                          </span>
                        )}
                        {isActive && (
                          <span className="absolute -top-2 -right-2 w-5 h-5 rounded-full bg-violet-500 border-2 border-[#0a0f1a] flex items-center justify-center shadow">
                            <span className="w-2 h-2 rounded-full bg-white animate-ping" />
                          </span>
                        )}
                      </button>
                    </React.Fragment>
                  );
                }

                if (node.kind === 'subnode') {
                  return (
                    <React.Fragment key={node.id}>
                      <button
                        type="button"
                        onClick={() => handleNodeClick(node)}
                        style={{
                          left: `${node.cx - SUB_R}px`,
                          top: `${node.cy - SUB_R}px`,
                          width: `${SUB_R * 2}px`,
                          height: `${SUB_R * 2}px`,
                        }}
                        className={`group absolute rounded-full border-2 flex items-center justify-center transition-all duration-300 focus:outline-none cursor-pointer ${
                          isActive
                            ? accent.activeBox
                            : isDone
                            ? 'bg-[#141c29] border-violet-400/70 shadow-[0_0_14px_rgba(167,139,250,0.2)]'
                            : 'bg-[#151b28] border-slate-600/80 hover:border-slate-400'
                        }`}
                      >
                        {/* Top Sub-Node Input Port */}
                        <span
                          className={`absolute -top-[5px] left-1/2 -translate-x-1/2 w-2 h-2 rotate-45 border ${
                            isActive || isDone ? 'bg-violet-400 border-white' : 'bg-slate-600 border-slate-400'
                          }`}
                        />
                        <Icon className={`w-5 h-5 transition-transform group-hover:scale-110 ${isActive || isDone ? accent.icon : 'text-slate-300'}`} />
                      </button>

                      <div
                        onClick={() => handleNodeClick(node)}
                        style={{
                          left: `${node.cx - 42}px`,
                          top: `${node.cy + SUB_R + 7}px`,
                          width: '84px',
                        }}
                        className="absolute text-center cursor-pointer select-none"
                      >
                        <div className={`text-[11px] font-semibold leading-tight ${isActive || isDone ? 'text-white' : 'text-slate-300'}`}>
                          {node.title}
                        </div>
                        <div className="text-[9.5px] text-slate-400 leading-tight mt-0.5">
                          {node.subtitle}
                        </div>
                      </div>
                    </React.Fragment>
                  );
                }

                const isTrigger = node.kind === 'trigger';
                const tileSize = SQ_HALF * 2;
                const tileShape = isTrigger ? 'rounded-l-[34px] rounded-r-2xl' : 'rounded-2xl';

                return (
                  <React.Fragment key={node.id}>
                    <button
                      type="button"
                      onClick={() => handleNodeClick(node)}
                      style={{
                        left: `${node.cx - SQ_HALF}px`,
                        top: `${node.cy - SQ_HALF}px`,
                        width: `${tileSize}px`,
                        height: `${tileSize}px`,
                      }}
                      className={`group absolute ${tileShape} border-2 flex items-center justify-center transition-all duration-300 focus:outline-none cursor-pointer ${
                        isActive
                          ? `${accent.activeBox} scale-105`
                          : isDone
                          ? 'bg-[#141c29] border-emerald-500/70 shadow-[0_0_16px_rgba(16,185,129,0.18)]'
                          : 'bg-[#161c28] border-slate-600/80 hover:border-slate-400'
                      }`}
                    >
                      {!isTrigger && (
                        <span
                          className={`absolute -left-[6px] top-1/2 -translate-y-1/2 w-2.5 h-3.5 rounded-sm border ${
                            isActive || isDone ? 'bg-emerald-400 border-emerald-100' : 'bg-slate-600 border-slate-400'
                          }`}
                        />
                      )}

                      <span
                        className={`absolute -right-[6px] top-1/2 -translate-y-1/2 w-2.5 h-2.5 rounded-full border ${
                          isActive
                            ? 'bg-violet-400 border-white shadow-[0_0_8px_rgba(167,139,250,0.9)]'
                            : isDone
                            ? 'bg-emerald-400 border-emerald-100'
                            : 'bg-slate-600 border-slate-400'
                        }`}
                      />

                      <Icon
                        className={`w-7 h-7 transition-transform duration-300 group-hover:scale-110 ${
                          isActive || isDone ? accent.icon : 'text-slate-300'
                        }`}
                      />

                      {isDone && (
                        <span className="absolute -bottom-1.5 -right-1.5 w-5 h-5 rounded-full bg-emerald-500 border-2 border-[#0a0f1a] flex items-center justify-center shadow">
                          <Check className="w-3 h-3 text-white stroke-[3]" />
                        </span>
                      )}

                      {isActive && (
                        <span className="absolute -bottom-1.5 -right-1.5 w-5 h-5 rounded-full bg-violet-500 border-2 border-[#0a0f1a] flex items-center justify-center shadow">
                          <span className="w-2 h-2 rounded-full bg-white animate-ping" />
                        </span>
                      )}
                    </button>

                    <div
                      onClick={() => handleNodeClick(node)}
                      style={{
                        left: `${node.cx - 68}px`,
                        top: `${node.cy + SQ_HALF + 7}px`,
                        width: '136px',
                      }}
                      className="absolute text-center cursor-pointer select-none"
                    >
                      <div
                        className={`text-[11.5px] font-semibold leading-tight transition-colors ${
                          isActive ? 'text-white' : isDone ? 'text-slate-100' : 'text-slate-300'
                        }`}
                      >
                        {node.title}
                      </div>
                      <div className="text-[10px] text-slate-400 leading-tight mt-0.5">
                        {node.subtitle}
                      </div>
                    </div>
                  </React.Fragment>
                );
              })}
            </div>
          </div>

          {/* Bottom Step Summary Bar */}
          <div className="px-5 py-3.5 bg-[#0f1523] border-t border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 text-xs sm:text-sm text-slate-300">
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-violet-500/15 border border-violet-500/30 text-violet-300 text-xs font-semibold shrink-0">
                {inspectedNode.title}
              </span>
              <span>{inspectedNode.summary}</span>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              {[0, 1, 2, 3, 4].map((step) => (
                <button
                  key={step}
                  type="button"
                  aria-label={`Jump to step ${step + 1}`}
                  onClick={() => {
                    setSelectedNodeId(null);
                    setActiveStage(step);
                    setIsPlaying(false);
                  }}
                  className={`h-2 rounded-full transition-all ${
                    activeStage === step
                      ? 'w-7 bg-violet-400'
                      : activeStage > step
                      ? 'w-2.5 bg-emerald-400'
                      : 'w-2.5 bg-slate-700 hover:bg-slate-600'
                  }`}
                />
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export default WorkflowShowcase;
