import React, { useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertTriangle, CheckCircle2, Info, X, XCircle } from 'lucide-react';
import { ToastMessage } from '../../types';

export const BrandLogo: React.FC<{
  size?: 'sm' | 'md' | 'lg';
  showTagline?: boolean;
}> = ({ size = 'md', showTagline = false }) => {
  const iconDim = size === 'sm' ? 'h-8 w-8' : size === 'lg' ? 'h-11 w-11' : 'h-9 w-9';
  const textSize = size === 'sm' ? 'text-xl' : size === 'lg' ? 'text-3xl' : 'text-2xl';

  return (
    <div className="flex items-center gap-2.5">
      <div
        className={`${iconDim} flex items-center justify-center rounded-xl bg-[#253A2E] text-[#FAF8F3] shadow-sm`}
      >
        <svg viewBox="0 0 32 32" className="h-5 w-5" fill="none" aria-hidden="true">
          <path
            d="M5 11.5C5 8.5 7.5 6 10.5 6H21.5C24.5 6 27 8.5 27 11.5"
            stroke="#D8874A"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          <path d="M10 15V22" stroke="#FAF8F3" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M16 12.5V24.5" stroke="#FAF8F3" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M22 15V22" stroke="#FAF8F3" strokeWidth="2.4" strokeLinecap="round" />
        </svg>
      </div>
      <div>
        <span className={`font-serif tracking-tight text-[#292821] ${textSize}`}>
          Kadai<span className="text-[#354B3B]">Kural</span>
        </span>
        {showTagline && (
          <p className="text-[11px] font-medium tracking-wider text-[#777467] uppercase">
            One Voice. Your Entire Shop.
          </p>
        )}
      </div>
    </div>
  );
};

export const Card: React.FC<{
  children: React.ReactNode;
  className?: string;
  hover?: boolean;
  onClick?: () => void;
}> = ({ children, className = '', hover = false, onClick }) => {
  return (
    <div
      onClick={onClick}
      className={`rounded-2xl border border-[#E2D9CB] bg-[#FAF8F3] p-5 sm:p-6 transition-all duration-200 ${
        hover
          ? 'hover:-translate-y-0.5 hover:border-[#C9BFA9] hover:shadow-[0_12px_30px_-14px_rgba(37,58,46,0.14)]'
          : 'shadow-[0_4px_18px_-12px_rgba(41,40,33,0.08)]'
      } ${onClick ? 'cursor-pointer' : ''} ${className}`}
    >
      {children}
    </div>
  );
};

export const Badge: React.FC<{
  children: React.ReactNode;
  variant?: 'default' | 'green' | 'orange' | 'red' | 'muted';
  className?: string;
}> = ({ children, variant = 'default', className = '' }) => {
  const styles: Record<string, string> = {
    default: 'bg-[#EDE5D7] text-[#292821] border-[#E2D9CB]',
    green: 'bg-[#354B3B]/10 text-[#253A2E] border-[#7C927B]/40',
    orange: 'bg-[#F3DFCC] text-[#9E5622] border-[#D8874A]/40',
    red: 'bg-[#C76B5D]/15 text-[#9B4134] border-[#C76B5D]/35',
    muted: 'bg-[#F5F0E6] text-[#777467] border-[#E2D9CB]',
  };
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium ${styles[variant]} ${className}`}
    >
      {children}
    </span>
  );
};

export const Button: React.FC<
  React.ButtonHTMLAttributes<HTMLButtonElement> & {
    variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger' | 'accent';
    size?: 'sm' | 'md' | 'lg';
  }
> = ({ variant = 'primary', size = 'md', className = '', children, ...props }) => {
  const variants: Record<string, string> = {
    primary: 'bg-[#253A2E] text-[#FAF8F3] hover:bg-[#354B3B] shadow-sm',
    secondary: 'bg-[#EDE5D7] text-[#292821] hover:bg-[#E2D9CB]',
    outline: 'border border-[#E2D9CB] bg-[#FAF8F3] text-[#292821] hover:bg-[#EDE5D7]',
    ghost: 'text-[#777467] hover:bg-[#EDE5D7]/70 hover:text-[#292821]',
    danger: 'bg-[#C76B5D] text-[#FAF8F3] hover:bg-[#b55a4c]',
    accent: 'bg-[#D8874A] text-[#FAF8F3] hover:bg-[#c5773c] shadow-sm',
  };
  const sizes: Record<string, string> = {
    sm: 'px-3 py-1.5 text-xs rounded-xl min-h-[34px]',
    md: 'px-4 py-2.5 text-sm rounded-xl min-h-[42px]',
    lg: 'px-6 py-3.5 text-base rounded-2xl min-h-[48px]',
  };
  return (
    <button
      {...props}
      className={`inline-flex items-center justify-center gap-2 font-medium transition-all duration-150 active:scale-[0.98] disabled:opacity-50 disabled:pointer-events-none cursor-pointer ${variants[variant]} ${sizes[size]} ${className}`}
    >
      {children}
    </button>
  );
};

export const Modal: React.FC<{
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}> = ({ open, onClose, title, subtitle, children }) => {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && open) onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label={title}
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-[#292821]/40 backdrop-blur-[2px]"
          />
          <motion.div
            initial={{ opacity: 0, y: 18, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.97 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className="relative z-10 w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-3xl border border-[#E2D9CB] bg-[#FAF8F3] p-6 shadow-2xl"
          >
            <div className="mb-5 flex items-start justify-between gap-4">
              <div>
                <h2 className="font-serif text-2xl text-[#292821]">{title}</h2>
                {subtitle && <p className="mt-1 text-sm text-[#777467]">{subtitle}</p>}
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close modal"
                className="rounded-xl p-2 text-[#777467] hover:bg-[#EDE5D7] hover:text-[#292821] cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            {children}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};

export const EmptyState: React.FC<{
  icon: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
}> = ({ icon, title, description, action }) => (
  <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[#E2D9CB] bg-[#FAF8F3]/60 px-6 py-12 text-center">
    <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#EDE5D7] text-[#354B3B]">
      {icon}
    </div>
    <h3 className="text-base font-semibold text-[#292821]">{title}</h3>
    <p className="mt-1 max-w-sm text-sm text-[#777467]">{description}</p>
    {action && <div className="mt-4">{action}</div>}
  </div>
);

export const ToastContainer: React.FC<{
  toasts: ToastMessage[];
  onDismiss: (id: string) => void;
}> = ({ toasts, onDismiss }) => {
  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed right-4 bottom-20 sm:bottom-5 z-50 flex w-full max-w-sm flex-col gap-2 pl-8 sm:pl-0"
    >
      <AnimatePresence>
        {toasts.map((toast) => {
          const icon =
            toast.type === 'success' ? (
              <CheckCircle2 className="h-5 w-5 text-[#68886C]" />
            ) : toast.type === 'warning' ? (
              <AlertTriangle className="h-5 w-5 text-[#C18A4D]" />
            ) : toast.type === 'error' ? (
              <XCircle className="h-5 w-5 text-[#C76B5D]" />
            ) : (
              <Info className="h-5 w-5 text-[#354B3B]" />
            );
          return (
            <motion.div
              key={toast.id}
              initial={{ opacity: 0, y: 16, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 10, scale: 0.96 }}
              className="pointer-events-auto flex items-start gap-3 rounded-2xl border border-[#E2D9CB] bg-[#FAF8F3] p-4 shadow-lg"
            >
              <div className="mt-0.5 shrink-0">{icon}</div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-[#292821]">{toast.title}</p>
                {toast.description && (
                  <p className="mt-0.5 text-xs text-[#777467]">{toast.description}</p>
                )}
              </div>
              <button
                type="button"
                onClick={() => onDismiss(toast.id)}
                aria-label="Dismiss notification"
                className="rounded-lg p-1 text-[#777467] hover:bg-[#EDE5D7] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
};
