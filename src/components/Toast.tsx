import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { HugeiconsIcon } from '@hugeicons/react';
import {
  Alert02Icon,
  AlertCircleIcon,
  Cancel01Icon,
  CheckmarkCircle02Icon,
  InformationCircleIcon,
} from '@hugeicons/core-free-icons';

export interface ToastData {
  id: string;
  message: string;
  type: 'info' | 'success' | 'warning' | 'error';
  action?: {
    label: string;
    onClick: () => void;
  };
}

interface ToastProps {
  toast: ToastData | null;
  onDismiss: () => void;
}

export const Toast: React.FC<ToastProps> = ({ toast, onDismiss }) => {
  return (
    <AnimatePresence>
      {toast && (
        <motion.div
          key={toast.id}
          initial={{ opacity: 0, y: -16 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -16 }}
          transition={{ duration: 0.18, ease: 'easeOut' }}
          className="fixed top-5 left-1/2 -translate-x-1/2 z-50 max-w-lg w-[92vw] sm:w-auto pointer-events-auto"
        >
          <div
            className={`flex items-center gap-3 px-4 py-3 text-sm font-bold border-2 border-ink shadow-gdg-sm ${
              toast.type === 'success'
                ? 'bg-pastel-green text-ink'
                : toast.type === 'warning'
                ? 'bg-pastel-yellow text-ink'
                : toast.type === 'error'
                ? 'bg-pastel-pink text-ink'
                : 'bg-pastel-blue text-ink'
            }`}
          >
            <div className="shrink-0">
              {toast.type === 'success' && (
                <HugeiconsIcon icon={CheckmarkCircle02Icon} size={18} strokeWidth={2.25} className="text-gdg-green-hover" />
              )}
              {toast.type === 'warning' && (
                <HugeiconsIcon icon={Alert02Icon} size={18} strokeWidth={2.25} className="text-ink" />
              )}
              {toast.type === 'error' && (
                <HugeiconsIcon icon={AlertCircleIcon} size={18} strokeWidth={2.25} className="text-gdg-red" />
              )}
              {toast.type === 'info' && (
                <HugeiconsIcon icon={InformationCircleIcon} size={18} strokeWidth={2.25} className="text-link" />
              )}
            </div>

            <p className="text-xs sm:text-sm font-bold leading-snug flex-1 pr-1">{toast.message}</p>

            {toast.action && (
              <button
                type="button"
                onClick={() => {
                  toast.action?.onClick();
                  onDismiss();
                }}
                className="shrink-0 text-xs font-bold px-3 py-1 bg-white text-ink border-2 border-ink hover:bg-pastel-yellow transition-colors cursor-pointer"
              >
                {toast.action.label}
              </button>
            )}

            <button
              type="button"
              onClick={onDismiss}
              className="shrink-0 text-ink/70 hover:text-ink p-1 transition-colors cursor-pointer"
              aria-label="Close notification"
            >
              <HugeiconsIcon icon={Cancel01Icon} size={16} strokeWidth={2.5} />
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
