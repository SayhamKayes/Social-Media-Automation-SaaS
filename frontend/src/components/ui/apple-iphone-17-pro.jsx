import React from 'react';
import { Wifi } from 'lucide-react';

const FRAME_STYLES = {
  graphite: {
    outer: 'from-zinc-700 via-zinc-800 to-zinc-900',
    ring: 'ring-zinc-600/60',
    button: 'bg-zinc-700'
  },
  silver: {
    outer: 'from-slate-200 via-slate-300 to-slate-400',
    ring: 'ring-white/70',
    button: 'bg-slate-300'
  },
  gold: {
    outer: 'from-amber-200 via-orange-300 to-amber-500',
    ring: 'ring-amber-200/70',
    button: 'bg-amber-400'
  },
  blue: {
    outer: 'from-sky-600 via-blue-700 to-indigo-900',
    ring: 'ring-sky-400/50',
    button: 'bg-blue-700'
  }
};

const ISLAND_DIMENSIONS = {
  default: 'w-[96px] h-[25px] rounded-full',
  expanded: 'w-[144px] h-[27px] rounded-full',
  large: 'w-[178px] h-[34px] rounded-[20px]',
  ultra: 'w-[216px] h-[44px] rounded-[22px]'
};

export function IPhone17ProMax({
  batteryLevel = 94,
  dynamicIslandSize = 'default',
  frameColor = 'graphite',
  onDynamicIslandTap,
  signalStrength = 3,
  time = '9:41',
  children
}) {
  const palette = FRAME_STYLES[frameColor] || FRAME_STYLES.graphite;
  const islandCls = ISLAND_DIMENSIONS[dynamicIslandSize] || ISLAND_DIMENSIONS.default;
  const clampedBattery = Math.max(5, Math.min(100, Number(batteryLevel) || 94));
  const clampedSignal = Math.max(1, Math.min(4, Number(signalStrength) || 3));

  return (
    <div className="relative mx-auto w-full max-w-[336px] select-none">
      {/* Side Hardware Buttons */}
      <span className={`absolute -left-[3px] top-[96px] h-6 w-[3px] rounded-l ${palette.button}`} />
      <span className={`absolute -left-[3px] top-[134px] h-11 w-[3px] rounded-l ${palette.button}`} />
      <span className={`absolute -left-[3px] top-[186px] h-11 w-[3px] rounded-l ${palette.button}`} />
      <span className={`absolute -right-[3px] top-[150px] h-16 w-[3px] rounded-r ${palette.button}`} />

      {/* Titanium Outer Chassis */}
      <div
        className={`relative rounded-[48px] bg-gradient-to-b ${palette.outer} p-[4px] shadow-[0_24px_60px_-15px_rgba(0,0,0,0.75)] ring-1 ${palette.ring}`}
      >
        {/* Inner Ceramic Black Bezel */}
        <div className="relative rounded-[44px] bg-black p-[9px]">
          {/* OLED Screen */}
          <div className="relative flex h-[590px] w-full flex-col overflow-hidden rounded-[36px] bg-white text-slate-900">
            {/* iOS Top Status Bar + Interactive Dynamic Island */}
            <div className="relative z-20 flex h-11 shrink-0 items-center justify-between bg-white/95 px-5 pt-1 backdrop-blur-sm">
              <span className="text-[11px] font-bold tracking-tight text-slate-900">
                {time}
              </span>

              <button
                type="button"
                onClick={onDynamicIslandTap}
                title="Tap Dynamic Island"
                className={`absolute left-1/2 top-2.5 flex -translate-x-1/2 items-center justify-between bg-black px-2.5 text-white shadow-inner transition-all duration-300 ${islandCls}`}
              >
                <span className="h-2 w-2 rounded-full bg-emerald-400/90" />
                {dynamicIslandSize !== 'default' && (
                  <span className="truncate px-1.5 text-[9px] font-semibold tracking-wide text-slate-200">
                    {dynamicIslandSize === 'ultra'
                      ? 'AutoPost Live Preview'
                      : dynamicIslandSize === 'large'
                        ? 'Preview Active'
                        : 'Live'}
                  </span>
                )}
                <span className="h-2.5 w-2.5 rounded-full bg-zinc-800 ring-1 ring-zinc-700" />
              </button>

              <div className="flex items-center space-x-1.5 text-slate-900">
                {/* Signal Bars */}
                <div className="flex items-end space-x-[1.5px]" aria-label="Signal">
                  {[1, 2, 3, 4].map((bar) => (
                    <span
                      key={bar}
                      className={`w-[2.5px] rounded-xs ${
                        bar <= clampedSignal ? 'bg-slate-900' : 'bg-slate-300'
                      }`}
                      style={{ height: `${4 + bar * 2}px` }}
                    />
                  ))}
                </div>
                <Wifi className="h-3 w-3 stroke-[2.4]" />
                {/* Battery Indicator */}
                <div className="flex items-center space-x-0.5">
                  <div className="relative h-[10px] w-[19px] rounded-[3px] border border-slate-900/70 p-[1px]">
                    <div
                      className="h-full rounded-[1.5px] bg-slate-900"
                      style={{ width: `${clampedBattery}%` }}
                    />
                  </div>
                  <span className="h-1 w-[1.5px] rounded-r bg-slate-900/70" />
                </div>
              </div>
            </div>

            {/* Screen Body */}
            <div className="flex flex-1 flex-col overflow-y-auto">
              {children}
            </div>

            {/* iOS Home Indicator */}
            <div className="flex h-5 shrink-0 items-center justify-center bg-white/95">
              <div className="h-1 w-24 rounded-full bg-slate-900/80" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default IPhone17ProMax;

