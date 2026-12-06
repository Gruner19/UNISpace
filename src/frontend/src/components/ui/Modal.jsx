/**
 * Modal.jsx — Modal estilo Mockup
 * Overlay, cierre por Escape/overlay, foco trap y accesibilidad.
 */
import { useEffect, useRef, useCallback, useLayoutEffect } from 'react';
import { createPortal } from 'react-dom';

const SIZE_STYLES = {
  sm: { maxWidth: '400px' },
  md: { maxWidth: '560px' },
  lg: { maxWidth: '720px' },
  xl: { maxWidth: '960px' },
  full: { maxWidth: 'calc(100vw - 2rem)', width: 'calc(100vw - 2rem)' },
};

export function Modal({
  isOpen,
  onClose,
  title,
  children,
  footer,
  size = 'md',
  closeOnOverlay = true,
  closeOnEscape = true,
  showCloseButton = true,
}) {
  const modalRef = useRef(null);
  const previousActiveElement = useRef(null);
  const handleKeyDownRef = useRef(null);
  const trapFocusRef = useRef(null);

  const handleKeyDown = useCallback((e) => {
    if (!closeOnEscape || e.key !== 'Escape') return;
    onClose();
  }, [closeOnEscape, onClose]);

  const handleOverlayClick = useCallback((e) => {
    if (closeOnOverlay && e.target === e.currentTarget) {
      onClose();
    }
  }, [closeOnOverlay, onClose]);

  const trapFocus = useCallback((e) => {
    if (e.key !== 'Tab' || !modalRef.current) return;
    const focusable = modalRef.current.querySelectorAll(
      'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
    );
    if (!focusable.length) return;
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  }, []);

  // Keep refs updated without re-triggering effects
  useLayoutEffect(() => {
    handleKeyDownRef.current = handleKeyDown;
    trapFocusRef.current = trapFocus;
  }, [handleKeyDown, trapFocus]);

  // Wrapper handlers that use refs (stable identity)
  const stableKeyDown = useCallback((e) => {
    handleKeyDownRef.current?.(e);
  }, []);

  const stableTrapFocus = useCallback((e) => {
    trapFocusRef.current?.(e);
  }, []);

  useEffect(() => {
    if (isOpen) {
      previousActiveElement.current = document.activeElement;
      document.body.style.overflow = 'hidden';
      document.addEventListener('keydown', stableKeyDown);
      document.addEventListener('keydown', stableTrapFocus);
      const t = setTimeout(() => modalRef.current?.focus(), 0);
      return () => {
        clearTimeout(t);
        document.body.style.overflow = '';
        document.removeEventListener('keydown', stableKeyDown);
        document.removeEventListener('keydown', stableTrapFocus);
        if (previousActiveElement.current) previousActiveElement.current.focus();
      };
    }
    return undefined;
  }, [isOpen, stableKeyDown, stableTrapFocus]);

  if (!isOpen) return null;

  return createPortal(
    <div
      className="uni-modal-overlay"
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(24, 24, 27, 0.42)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 'var(--space-5)',
        zIndex: 1000,
      }}
      onClick={handleOverlayClick}
      role="presentation"
    >
      <div
        ref={modalRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby={title ? 'modal-title' : undefined}
        style={{
          width: '100%',
          ...(SIZE_STYLES[size] || SIZE_STYLES.md),
          background: 'var(--color-surface)',
          borderRadius: 'var(--radius-2xl)',
          boxShadow: '0 20px 50px rgba(0,0,0,0.2)',
          padding: 'var(--space-5)',
          display: 'flex',
          flexDirection: 'column',
          gap: 'var(--space-4)',
          maxHeight: '90vh',
          overflow: 'auto',
          outline: 'none',
        }}
      >
        {(title || showCloseButton) && (
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 'var(--space-3)' }}>
            {title && (
              <h2 id="modal-title" style={{ margin: 0, fontSize: 'var(--font-size-lg)', fontWeight: 600 }}>
                {title}
              </h2>
            )}
            {showCloseButton && (
              <button
                type="button"
                onClick={onClose}
                aria-label="Cerrar"
                style={{
                  height: '32px',
                  padding: '0 var(--space-3)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  border: '1px solid var(--color-border)',
                  borderRadius: 'var(--radius-md)',
                  background: 'var(--color-surface)',
                  color: 'var(--color-text-secondary)',
                  cursor: 'pointer',
                  fontSize: 'var(--font-size-sm)',
                  fontFamily: 'inherit',
                }}
              >
                Cerrar
              </button>
            )}
          </div>
        )}

        <div>{children}</div>

        {footer && (
          <div
            style={{
              display: 'flex',
              justifyContent: 'flex-end',
              gap: 'var(--space-3)',
              paddingTop: 'var(--space-3)',
              borderTop: '1px solid var(--color-border)',
              marginTop: 'auto',
            }}
          >
            {footer}
          </div>
        )}
      </div>
    </div>,
    document.body
  );
}

export default Modal;