import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { HugeiconsIcon } from '@hugeicons/react';
import {
  Alert02Icon,
  Cancel01Icon,
  Delete02Icon,
  Logout01Icon,
} from '@hugeicons/core-free-icons';

export interface ConfirmModalProps {
  isOpen: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: 'danger' | 'warning' | 'primary';
  icon?: 'logout' | 'delete' | 'warning';
  onConfirm: () => void;
  onCancel: () => void;
}

export const ConfirmModal: React.FC<ConfirmModalProps> = ({
  isOpen,
  title,
  message,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  variant = 'primary',
  icon = 'warning',
  onConfirm,
  onCancel,
}) => {
  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-ink/60">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0"
            onClick={onCancel}
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={{ duration: 0.16, ease: 'easeOut' }}
            className="relative w-full max-w-md bg-white border-2 border-ink shadow-gdg-lg p-6 sm:p-7 z-10 space-y-5"
          >
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-3">
                <div
                  className={`w-11 h-11 flex items-center justify-center shrink-0 border-2 border-ink ${
                    variant === 'danger'
                      ? 'bg-pastel-pink text-gdg-red'
                      : variant === 'warning'
                      ? 'bg-pastel-yellow text-ink'
                      : 'bg-pastel-blue text-link'
                  }`}
                >
                  {icon === 'logout' && <HugeiconsIcon icon={Logout01Icon} size={20} strokeWidth={2.25} />}
                  {icon === 'delete' && <HugeiconsIcon icon={Delete02Icon} size={20} strokeWidth={2.25} />}
                  {icon === 'warning' && <HugeiconsIcon icon={Alert02Icon} size={20} strokeWidth={2.25} />}
                </div>

                <div>
                  <h3 className="text-lg font-bold text-ink leading-tight">{title}</h3>
                  <p className="text-xs text-ink-muted font-medium mt-0.5">
                    Please confirm before continuing
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={onCancel}
                className="w-8 h-8 inline-flex items-center justify-center border-2 border-ink bg-white hover:bg-pastel-yellow transition-colors cursor-pointer"
                aria-label="Close dialog"
              >
                <HugeiconsIcon icon={Cancel01Icon} size={16} strokeWidth={2.5} />
              </button>
            </div>

            <p className="text-sm text-ink-muted leading-relaxed font-medium">{message}</p>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={onCancel}
                className="px-4 py-2 text-xs sm:text-sm font-bold text-ink bg-surface border-2 border-ink hover:bg-pastel-yellow transition-colors cursor-pointer"
              >
                {cancelLabel}
              </button>

              <button
                type="button"
                onClick={() => {
                  onConfirm();
                  onCancel();
                }}
                className={`px-5 py-2 text-xs sm:text-sm font-bold border-2 border-ink shadow-gdg-sm active:translate-x-[2px] active:translate-y-[2px] active:shadow-none transition-all cursor-pointer ${
                  variant === 'danger'
                    ? 'bg-gdg-red hover:bg-gdg-red-hover text-white'
                    : variant === 'warning'
                    ? 'bg-gdg-yellow hover:bg-gdg-yellow-hover text-ink'
                    : 'bg-gdg-green hover:bg-gdg-green-hover text-white'
                }`}
              >
                {confirmLabel}
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
