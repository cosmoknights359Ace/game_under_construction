import { useEffect, useState } from 'react';
import type { ConsequenceNotification } from '../engine/storyTypes';

interface ConsequenceToastProps {
  notification: ConsequenceNotification | null;
}

export function ConsequenceToast({ notification }: ConsequenceToastProps) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (!notification) {
      setVisible(false);
      return;
    }
    setVisible(true);
    const timer = window.setTimeout(() => setVisible(false), 3800);
    return () => window.clearTimeout(timer);
  }, [notification]);

  if (!notification) return null;

  const accentColor =
    notification.tone === 'trust'
      ? '#d8a256'
      : notification.tone === 'tension'
        ? '#dc4c46'
        : '#9ea7b4';

  return (
    <div
      role="status"
      aria-live="polite"
      data-testid="consequence-toast"
      className={`pointer-events-none absolute top-5 left-5 sm:top-7 sm:left-7 z-30 transition-all duration-300 ease-out ${
        visible ? 'opacity-100 translate-y-0' : 'opacity-0 -translate-y-2'
      }`}
    >
      <div className="flex items-center gap-3 px-4 py-2.5 bg-[#0b0e13]/88 border border-white/12 shadow-[0_12px_30px_rgba(0,0,0,0.65)]">
        {/* Detroit-inspired geometric memory diamond SVG */}
        <svg
          width="16"
          height="16"
          viewBox="0 0 16 16"
          fill="none"
          aria-hidden="true"
          className="shrink-0"
        >
          <path
            d="M8 1.5L14.5 8L8 14.5L1.5 8L8 1.5Z"
            stroke={accentColor}
            strokeWidth="1.4"
          />
          <path d="M8 4.8L11.2 8L8 11.2L4.8 8L8 4.8Z" fill={accentColor} />
        </svg>
        <p className="text-[13px] sm:text-sm font-medium tracking-[0.015em] text-[#eceae4] whitespace-nowrap">
          {notification.text}
        </p>
      </div>
    </div>
  );
}
