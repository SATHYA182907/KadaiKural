import React, { useEffect, useRef, useState } from 'react';
import {
  animate,
  motion,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useTransform,
} from 'framer-motion';
import { formatINR } from '../../utils/formatters';

export const AnimatedCounter: React.FC<{
  value: number;
  currency?: boolean;
  suffix?: string;
  className?: string;
}> = ({ value, currency = false, suffix = '', className = '' }) => {
  const prefersReduced = useReducedMotion();
  const motionVal = useMotionValue(prefersReduced ? value : 0);
  const [display, setDisplay] = useState(prefersReduced ? value : 0);

  useEffect(() => {
    if (prefersReduced) {
      setDisplay(value);
      return;
    }
    const controls = animate(motionVal, value, {
      duration: 0.85,
      ease: [0.22, 1, 0.36, 1],
      onUpdate: (latest) => setDisplay(Math.round(latest)),
    });
    return () => controls.stop();
  }, [value, prefersReduced, motionVal]);

  return (
    <span className={className}>
      {currency ? formatINR(display) : display.toLocaleString('en-IN')}
      {suffix}
    </span>
  );
};

export const RevealOnScroll: React.FC<{
  children: React.ReactNode;
  delay?: number;
  y?: number;
  className?: string;
}> = ({ children, delay = 0, y = 24, className = '' }) => {
  const prefersReduced = useReducedMotion();
  if (prefersReduced) {
    return <div className={className}>{children}</div>;
  }
  return (
    <motion.div
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: 0.65, delay, ease: [0.22, 1, 0.36, 1] }}
      className={className}
    >
      {children}
    </motion.div>
  );
};

export const LineReveal: React.FC<{
  lines: string[];
  className?: string;
  lineClassName?: string;
  baseDelay?: number;
}> = ({ lines, className = '', lineClassName = '', baseDelay = 0.1 }) => {
  const prefersReduced = useReducedMotion();
  return (
    <div className={className}>
      {lines.map((line, i) => (
        <div key={line} className="overflow-hidden">
          <motion.span
            className={`block ${lineClassName}`}
            initial={prefersReduced ? false : { y: '105%', opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{
              duration: prefersReduced ? 0 : 0.72,
              delay: prefersReduced ? 0 : baseDelay + i * 0.11,
              ease: [0.22, 1, 0.36, 1],
            }}
          >
            {line}
          </motion.span>
        </div>
      ))}
    </div>
  );
};

export const MagneticButton: React.FC<{
  children: React.ReactNode;
  onClick?: () => void;
  className?: string;
  type?: 'button' | 'submit';
  ariaLabel?: string;
}> = ({ children, onClick, className = '', type = 'button', ariaLabel }) => {
  const prefersReduced = useReducedMotion();
  const ref = useRef<HTMLButtonElement>(null);
  const [offset, setOffset] = useState({ x: 0, y: 0 });

  const handleMouseMove = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (prefersReduced || !ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    const dx = e.clientX - (rect.left + rect.width / 2);
    const dy = e.clientY - (rect.top + rect.height / 2);
    setOffset({ x: dx * 0.14, y: dy * 0.14 });
  };

  return (
    <motion.button
      ref={ref}
      type={type}
      aria-label={ariaLabel}
      onClick={onClick}
      onMouseMove={handleMouseMove}
      onMouseLeave={() => setOffset({ x: 0, y: 0 })}
      animate={prefersReduced ? undefined : { x: offset.x, y: offset.y }}
      whileHover={prefersReduced ? undefined : { scale: 1.02 }}
      whileTap={prefersReduced ? undefined : { scale: 0.98 }}
      transition={{ type: 'spring', stiffness: 320, damping: 22 }}
      className={className}
    >
      {children}
    </motion.button>
  );
};

export const VoiceWaveform: React.FC<{
  active: boolean;
  mode?: 'idle' | 'listening' | 'processing' | 'success';
  bars?: number;
  className?: string;
  barColor?: string;
}> = ({ active, mode = 'idle', bars = 18, className = '', barColor = '#253A2E' }) => {
  const prefersReduced = useReducedMotion();

  return (
    <div
      className={`flex h-10 items-center justify-center gap-1 overflow-hidden ${className}`}
      aria-hidden="true"
    >
      {Array.from({ length: bars }).map((_, idx) => {
        const centerDist = Math.abs(idx - (bars - 1) / 2) / (bars / 2);
        const maxScale = mode === 'listening' ? 1 - centerDist * 0.45 : mode === 'processing' ? 0.65 : 0.35;
        const barHeightPx = Math.round(Math.min(36, (8 + (1 - centerDist) * 14) * (1.25 + maxScale * 0.45)));

        if (prefersReduced || !active) {
          return (
            <span
              key={idx}
              className="w-1 rounded-full transition-transform duration-300"
              style={{
                height: `${barHeightPx}px`,
                transform: mode === 'success' ? 'scaleY(0.6)' : 'scaleY(0.32)',
                backgroundColor: barColor,
                opacity: active ? 0.85 : 0.35,
              }}
            />
          );
        }

        return (
          <motion.span
            key={idx}
            className="w-1 rounded-full will-change-transform"
            style={{
              height: `${barHeightPx}px`,
              backgroundColor: barColor,
            }}
            animate={{
              scaleY: [0.28, 1, 0.36],
              opacity: [0.55, 1, 0.6],
            }}
            transition={{
              duration: mode === 'processing' ? 0.65 : 0.95,
              repeat: Infinity,
              delay: idx * 0.055,
              ease: 'easeInOut',
            }}
          />
        );
      })}
    </div>
  );
};

export interface StackedCardItem {
  id: string;
  eyebrow: string;
  title: string;
  description: string;
  exampleVoice: string;
  exampleOutput: string;
  accentColor: string;
  icon: React.ReactNode;
}

const StackedCard: React.FC<{
  item: StackedCardItem;
  index: number;
  total: number;
  progress: ReturnType<typeof useScroll>['scrollYProgress'];
}> = ({ item, index, total, progress }) => {
  const prefersReduced = useReducedMotion();
  const targetScale = 1 - (total - 1 - index) * 0.04;
  const rangeStart = index / total;
  const scale = useTransform(progress, [rangeStart, 1], [1, targetScale]);

  return (
    <div
      className="sticky"
      style={{
        top: `${96 + index * 24}px`,
        marginBottom: index === total - 1 ? '0px' : '48px',
      }}
    >
      <motion.div
        style={prefersReduced ? undefined : { scale }}
        className="rounded-3xl border border-[#E2D9CB] bg-[#FAF8F3] p-7 sm:p-10 shadow-[0_18px_48px_-20px_rgba(37,58,46,0.16)]"
      >
        <div className="grid gap-6 md:grid-cols-[1.2fr_0.9fr] md:items-center">
          <div>
            <div className="mb-4 flex items-center gap-3">
              <div
                className="flex h-11 w-11 items-center justify-center rounded-2xl text-[#FAF8F3]"
                style={{ backgroundColor: item.accentColor }}
              >
                {item.icon}
              </div>
              <span className="text-xs font-semibold tracking-[0.18em] text-[#777467] uppercase">
                {item.eyebrow}
              </span>
            </div>
            <h3 className="font-serif text-3xl sm:text-4xl text-[#292821] leading-tight">
              {item.title}
            </h3>
            <p className="mt-3 text-base sm:text-lg text-[#777467] leading-relaxed">
              {item.description}
            </p>
          </div>

          <div className="rounded-2xl border border-[#E2D9CB] bg-[#EDE5D7]/60 p-5">
            <p className="text-[11px] font-semibold tracking-wider text-[#777467] uppercase">
              Natural Shopkeeper Voice
            </p>
            <p className="mt-1.5 text-base font-medium text-[#292821]">
              “{item.exampleVoice}”
            </p>
            <div className="my-3 h-px bg-[#E2D9CB]" />
            <p className="text-[11px] font-semibold tracking-wider text-[#354B3B] uppercase">
              KadaiKural Action
            </p>
            <p className="mt-1.5 text-sm font-medium text-[#253A2E]">{item.exampleOutput}</p>
          </div>
        </div>
      </motion.div>
    </div>
  );
};

export const StackedCardsSection: React.FC<{ items: StackedCardItem[] }> = ({ items }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ['start start', 'end end'],
  });

  return (
    <div ref={containerRef} className="relative pt-4 pb-12">
      {items.map((item, idx) => (
        <StackedCard
          key={item.id}
          item={item}
          index={idx}
          total={items.length}
          progress={scrollYProgress}
        />
      ))}
    </div>
  );
};
