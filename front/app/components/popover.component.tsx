import { type CSSProperties, type ReactNode, type RefObject, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

import { POPOVER_OFFSET, POPOVER_PANEL_CLASSES, POPOVER_PLACEMENT } from '@constants';
import { usePopover } from '@hooks';
import type { PopoverPlacement } from '@app-types';

interface IPopoverProps {
  isOpen: boolean;
  onClose: () => void;
  anchorRef: RefObject<HTMLElement | null>;
  placement: PopoverPlacement;
  label: string;
  children: ReactNode;
  /** Aligne la largeur du panneau sur l’ancre (placements *Start). Défaut : true. */
  matchAnchorWidth?: boolean;
}

const MIN_POPOVER_SPACE_PX = 12 * 16;

function sidePanelVertical(rect: DOMRect): Pick<CSSProperties, 'top' | 'bottom' | 'maxHeight'> {
  const spaceDown = window.innerHeight - rect.top - POPOVER_OFFSET;
  const spaceUp = rect.bottom - POPOVER_OFFSET;
  // Toujours prendre le sens qui offre le plus de hauteur.
  if (spaceUp > spaceDown) {
    return {
      bottom: window.innerHeight - rect.bottom,
      maxHeight: Math.max(0, spaceUp),
    };
  }
  return {
    top: rect.top,
    maxHeight: Math.max(0, spaceDown),
  };
}

function getPanelStyle(anchor: HTMLElement, placement: PopoverPlacement, matchAnchorWidth: boolean): CSSProperties {
  const rect = anchor.getBoundingClientRect();

  if (placement === POPOVER_PLACEMENT.rightStart) {
    return {
      ...sidePanelVertical(rect),
      left: rect.right + POPOVER_OFFSET,
    };
  }

  if (placement === POPOVER_PLACEMENT.leftStart) {
    return {
      ...sidePanelVertical(rect),
      right: window.innerWidth - rect.left + POPOVER_OFFSET,
    };
  }

  const spaceBelow = window.innerHeight - rect.bottom - 2 * POPOVER_OFFSET;
  const spaceAbove = rect.top - 2 * POPOVER_OFFSET;
  const preferTop =
    placement === POPOVER_PLACEMENT.topStart ||
    placement === POPOVER_PLACEMENT.topEnd ||
    ((placement === POPOVER_PLACEMENT.bottomStart || placement === POPOVER_PLACEMENT.bottomEnd) &&
      spaceBelow < MIN_POPOVER_SPACE_PX &&
      spaceAbove > spaceBelow);

  const alignEnd = placement === POPOVER_PLACEMENT.bottomEnd || placement === POPOVER_PLACEMENT.topEnd;
  const horizontal = alignEnd
    ? { right: window.innerWidth - rect.right }
    : { left: rect.left, ...(matchAnchorWidth ? { width: rect.width } : {}) };

  if (preferTop) {
    return {
      bottom: window.innerHeight - rect.top + POPOVER_OFFSET,
      ...horizontal,
      maxHeight: Math.max(0, spaceAbove),
    };
  }

  return {
    top: rect.bottom + POPOVER_OFFSET,
    ...horizontal,
    maxHeight: Math.max(0, spaceBelow),
  };
}

export function Popover({
  isOpen,
  onClose,
  anchorRef,
  placement,
  label,
  children,
  matchAnchorWidth = true,
}: IPopoverProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const [style, setStyle] = useState<CSSProperties | null>(null);

  usePopover(isOpen, onClose, panelRef, anchorRef);

  useLayoutEffect(() => {
    if (!isOpen) {
      setStyle(null);
      return;
    }

    function reposition(): void {
      const anchor = anchorRef.current;
      if (anchor) setStyle(getPanelStyle(anchor, placement, matchAnchorWidth));
    }

    reposition();
    window.addEventListener('resize', reposition);
    return () => window.removeEventListener('resize', reposition);
  }, [isOpen, placement, anchorRef, matchAnchorWidth]);

  if (!isOpen || typeof document === 'undefined') return null;

  return createPortal(
    <div
      ref={panelRef}
      tabIndex={-1}
      role="dialog"
      aria-label={label}
      style={style ?? undefined}
      className={POPOVER_PANEL_CLASSES}
    >
      {children}
    </div>,
    document.body,
  );
}
