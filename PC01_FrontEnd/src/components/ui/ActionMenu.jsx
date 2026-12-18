/*
 * @institucion   Universidad Nacional de Loja
 * @carrera       Pedagogía de las Ciencias Experimentales - Informática
 * @asignatura    Programación Web
 * @docente       Johnny H. Sánchez L.
 * @proyecto      Sistema de Gestión de Prácticas (SGP)
 * @estudiante    Cristhian Hipólito Girón Chamba (cristhian.giron@unl.edu.ec)
 * @file          ActionMenu.jsx
 * @fecha         2026-11-09 11:08:16
 * @nota          Implementa el componente ActionMenu de la interfaz del SGP.
 */

import { resolveActionIntent } from '../../utils/actionIntent';
import { Fragment, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { IconButton } from './IconButton';
import { MoreVertical } from 'lucide-react';
import { getPortalRoot } from '../../utils/portal';

const VIEWPORT_GAP = 12;
const MENU_GAP = 8;
const MIN_MENU_WIDTH = 192;
const MIN_VISIBLE_HEIGHT = 120;

export function ActionMenu({ actions, label = 'Acciones' }) {
  const [open, setOpen] = useState(false);
  const [popoverStyle, setPopoverStyle] = useState(getHiddenPopoverStyle());
  const ref = useRef(null);
  const popoverRef = useRef(null);
  const rafRef = useRef(null);
  // Keep menus above their dialog panel and inside its keyboard focus boundary.
  const portalRoot = ref.current?.closest('[role="dialog"]') || getPortalRoot();

  useEffect(() => {
    const handleOutsideClick = (event) => {
      const target = event.target;
      const clickedTrigger = ref.current?.contains(target);
      const clickedPopover = popoverRef.current?.contains(target);

      if (!clickedTrigger && !clickedPopover) {
        setOpen(false);
      }
    };

    const handleEsc = (event) => {
      if (event.key === 'Escape') {
        setOpen(false);
      }
    };

    const handleFocusOutside = (event) => {
      const focusedTrigger = ref.current?.contains(event.target);
      const focusedPopover = popoverRef.current?.contains(event.target);
      if (!focusedTrigger && !focusedPopover) setOpen(false);
    };

    document.addEventListener('pointerdown', handleOutsideClick);
    document.addEventListener('keydown', handleEsc);
    document.addEventListener('focusin', handleFocusOutside);

    return () => {
      document.removeEventListener('pointerdown', handleOutsideClick);
      document.removeEventListener('keydown', handleEsc);
      document.removeEventListener('focusin', handleFocusOutside);
    };
  }, []);

  useLayoutEffect(() => {
    if (!open) {
      setPopoverStyle(getHiddenPopoverStyle());
      return undefined;
    }

    const updatePosition = () => {
      const trigger = ref.current;
      const popover = popoverRef.current;

      if (!trigger || !popover) {
        return;
      }

      const triggerRect = trigger.getBoundingClientRect();
      const triggerIsVisible =
        triggerRect.width > 0 &&
        triggerRect.height > 0 &&
        triggerRect.bottom >= 0 &&
        triggerRect.top <= window.innerHeight &&
        triggerRect.right >= 0 &&
        triggerRect.left <= window.innerWidth;

      if (!triggerIsVisible) {
        setOpen(false);
        return;
      }

      const nextPosition = getPopoverPosition(triggerRect, popover, !trigger.closest('[role="dialog"]'));

      setPopoverStyle(nextPosition.style);
    };

    const schedulePosition = () => {
      if (rafRef.current) {
        window.cancelAnimationFrame(rafRef.current);
      }

      rafRef.current = window.requestAnimationFrame(updatePosition);
    };

    updatePosition();
    window.addEventListener('resize', schedulePosition);
    window.addEventListener('scroll', schedulePosition, true);

    const resizeObserver = typeof ResizeObserver !== 'undefined'
      ? new ResizeObserver(schedulePosition)
      : null;

    if (resizeObserver && ref.current && popoverRef.current) {
      resizeObserver.observe(ref.current);
      resizeObserver.observe(popoverRef.current);
    }

    return () => {
      if (rafRef.current) {
        window.cancelAnimationFrame(rafRef.current);
      }
      resizeObserver?.disconnect();
      window.removeEventListener('resize', schedulePosition);
      window.removeEventListener('scroll', schedulePosition, true);
    };
  }, [open]);

  const handleAction = (action) => {
    setOpen(false);
    action.onClick?.();
  };

  return (
    <div className="relative z-auto inline-flex" ref={ref}>
      <IconButton label={label} icon={MoreVertical} aria-haspopup="menu"
        aria-expanded={open} onClick={() => setOpen((current) => !current)} />

      {open &&
        portalRoot &&
        createPortal(
          <div
            ref={popoverRef}
            className="sgp-popover fixed z-[100000] max-w-[calc(100vw-1.5rem)] overflow-auto rounded-[var(--sgp-radius-popover)] border border-line bg-panel shadow-soft dark:border-line dark:bg-surface dark:text-ink"
            role="menu"
            aria-label={label}
            style={popoverStyle}
          >
            {actions.map((action, index) => (
              <Fragment key={action.key ?? `${action.label}-${index}`}>
                {index > 0 && action.section && actions[index - 1].section !== action.section && (
                  <div aria-hidden="true" className="my-1 border-t border-line dark:border-line" />
                )}
                <span title={action.title || action.disabledReason || ''}>
                  <button
                    type="button"
                    role="menuitem"
                    data-intent={resolveActionIntent(action.label, action.intent || action.tone)}
                    className="sgp-action-menu-item flex w-full items-center gap-3 bg-transparent px-4 py-3 text-left text-sm font-medium text-body transition-colors hover:bg-primary hover:text-inverse disabled:cursor-not-allowed disabled:opacity-55 disabled:hover:bg-transparent disabled:hover:text-body dark:text-ink dark:hover:bg-hover-soft dark:hover:text-accent-strong dark:disabled:hover:text-ink"
                    disabled={action.disabled}
                    onClick={() => handleAction(action)}
                    title={action.title || action.disabledReason || ''}
                  >
                    {action.icon && <action.icon aria-hidden="true" size={16} />}
                    <span>{action.label}</span>
                  </button>
                </span>
              </Fragment>
            ))}
          </div>,
          portalRoot
        )}
    </div>
  );
}

function getHiddenPopoverStyle() {
  return {
    left: 0,
    top: 0,
    visibility: 'hidden',
  };
}

function getPopoverPosition(triggerRect, popover, avoidTopbar = true) {
  const viewportWidth = window.innerWidth;
  const viewportHeight = window.innerHeight;
  const topbar = avoidTopbar ? document.querySelector('.sgp-app-topbar')?.getBoundingClientRect() : null;
  const safeTop = topbar && topbar.bottom > 0 && topbar.top <= VIEWPORT_GAP
    ? topbar.bottom + VIEWPORT_GAP
    : VIEWPORT_GAP;
  const availableBelow = viewportHeight - triggerRect.bottom - MENU_GAP - VIEWPORT_GAP;
  const availableAbove = triggerRect.top - MENU_GAP - safeTop;
  const naturalHeight = popover.scrollHeight || popover.offsetHeight || MIN_VISIBLE_HEIGHT;
  const naturalWidth = popover.offsetWidth || MIN_MENU_WIDTH;
  const placement = availableBelow >= naturalHeight || availableBelow >= availableAbove
    ? 'bottom'
    : 'top';
  const availableHeight = placement === 'bottom' ? availableBelow : availableAbove;
  const maxViewportHeight = Math.max(48, viewportHeight - safeTop - VIEWPORT_GAP);
  const maxViewportWidth = Math.max(48, viewportWidth - VIEWPORT_GAP * 2);
  const maxHeight = Math.min(maxViewportHeight, Math.max(MIN_VISIBLE_HEIGHT, availableHeight));
  const minWidth = Math.max(MIN_MENU_WIDTH, Math.ceil(triggerRect.width));
  const popoverWidth = Math.min(Math.max(naturalWidth, minWidth), maxViewportWidth);
  const popoverHeight = Math.min(naturalHeight, maxHeight);
  const topCandidate = placement === 'bottom'
    ? triggerRect.bottom + MENU_GAP
    : triggerRect.top - popoverHeight - MENU_GAP;

  const leftCandidates = [
    triggerRect.right - popoverWidth,
    triggerRect.left,
    triggerRect.left + triggerRect.width / 2 - popoverWidth / 2,
  ];
  const left = leftCandidates.find((candidate) => fitsHorizontally(candidate, popoverWidth, viewportWidth))
    ?? clamp(triggerRect.right - popoverWidth, VIEWPORT_GAP, viewportWidth - popoverWidth - VIEWPORT_GAP);

  return {
    style: {
      left: clamp(left, VIEWPORT_GAP, viewportWidth - popoverWidth - VIEWPORT_GAP),
      top: clamp(topCandidate, safeTop, viewportHeight - popoverHeight - VIEWPORT_GAP),
      maxHeight,
      minWidth,
      visibility: 'visible',
    },
  };
}

function fitsHorizontally(left, width, viewportWidth) {
  return left >= VIEWPORT_GAP && left + width <= viewportWidth - VIEWPORT_GAP;
}

function clamp(value, min, max) {
  if (max < min) {
    return min;
  }

  return Math.min(Math.max(value, min), max);
}
