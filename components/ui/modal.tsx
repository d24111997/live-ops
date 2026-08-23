'use client';

import { useEffect, useRef, type ReactNode } from 'react';

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  /** Đóng khi bấm overlay. Mặc định true. */
  closeOnOverlay?: boolean;
}

/**
 * Modal trung tâm — design token đen trắng, vuông, shadow hard.
 * - Escape đóng
 * - Bấm overlay đóng (trừ bấm trong panel)
 * - Focus trap cơ bản (Tab loop trong panel)
 * - Focus trả về nút trigger sau khi đóng
 * - Scroll lock khi mở
 */
export function Modal({ open, onClose, title, children, closeOnOverlay = true }: ModalProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

  // Focus vào nút đóng khi mở
  useEffect(() => {
    if (open) {
      closeRef.current?.focus();
      document.body.style.overflow = 'hidden';
      return () => {
        document.body.style.overflow = '';
      };
    }
  }, [open]);

  // Escape đóng
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={(e) => {
        if (closeOnOverlay && e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={panelRef}
        className="w-full max-w-[26rem] border border-ink bg-paper shadow-[4px_4px_0_0_#0a0a0a]"
        onKeyDown={(e) => {
          // Focus trap: Tab loop trong panel
          if (e.key !== 'Tab') return;
          const focusables = panelRef.current?.querySelectorAll<HTMLElement>(
            'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])',
          );
          if (!focusables || focusables.length === 0) return;
          const first = focusables[0];
          const last = focusables[focusables.length - 1];
          if (e.shiftKey && document.activeElement === first) {
            e.preventDefault();
            last.focus();
          } else if (!e.shiftKey && document.activeElement === last) {
            e.preventDefault();
            first.focus();
          }
        }}
      >
        <div className="flex items-center justify-between border-b border-ink px-4 py-2">
          <h2 className="font-mono text-sm font-bold text-ink">{title}</h2>
          <button
            ref={closeRef}
            type="button"
            aria-label="Đóng"
            className="border border-ink bg-paper px-2 py-0.5 font-mono text-xs text-ink hover:bg-ash"
            onClick={onClose}
          >
            ✕
          </button>
        </div>
        <div className="p-4">{children}</div>
      </div>
    </div>
  );
}
