import { useEffect, useRef, useState } from "react";
import { MoreVertical, Pencil, Trash2, type LucideIcon } from "lucide-react";

export interface ExtraRowAction {
  label: string;
  icon: LucideIcon;
  onSelect: () => void;
}

interface RowActionsMenuProps {
  label: string;
  onEdit: () => void;
  onDelete?: () => void;
  extraAction?: ExtraRowAction;
}

export function RowActionsMenu({
  label,
  onEdit,
  onDelete,
  extraAction,
}: RowActionsMenuProps) {
  const [open, setOpen] = useState(false);
  const [coords, setCoords] = useState<{ top: number; right: number }>({ top: 0, right: 0 });
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;

    function handleOutside(event: MouseEvent) {
      const target = event.target as Node;
      if (
        menuRef.current &&
        !menuRef.current.contains(target) &&
        triggerRef.current &&
        !triggerRef.current.contains(target)
      ) {
        setOpen(false);
      }
    }

    function handleEscape(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }

    function handleScroll() {
      setOpen(false);
    }

    window.addEventListener("mousedown", handleOutside);
    window.addEventListener("keydown", handleEscape);
    window.addEventListener("scroll", handleScroll, true);
    return () => {
      window.removeEventListener("mousedown", handleOutside);
      window.removeEventListener("keydown", handleEscape);
      window.removeEventListener("scroll", handleScroll, true);
    };
  }, [open]);

  function toggleMenu() {
    if (open) {
      setOpen(false);
      return;
    }
    const rect = triggerRef.current?.getBoundingClientRect();
    if (rect) {
      const menuHeight = extraAction ? 132 : 92;
      const openUpward = rect.bottom + menuHeight > window.innerHeight - 16;
      setCoords({
        top: openUpward ? Math.max(8, rect.top - menuHeight - 4) : rect.bottom + 4,
        right: Math.max(12, window.innerWidth - rect.right),
      });
    }
    setOpen(true);
  }

  const ExtraIcon = extraAction?.icon;

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        className="btn-icon"
        aria-label={`Actions for ${label}`}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={toggleMenu}
      >
        <MoreVertical size={16} />
      </button>

      {open && (
        <div
          ref={menuRef}
          role="menu"
          className="context-menu"
          style={{ top: `${coords.top}px`, right: `${coords.right}px` }}
        >
          <button
            type="button"
            role="menuitem"
            className="context-menu-item"
            onClick={() => {
              setOpen(false);
              onEdit();
            }}
          >
            <Pencil size={14} aria-hidden="true" />
            <span>Edit</span>
          </button>

          {extraAction && ExtraIcon && (
            <button
              type="button"
              role="menuitem"
              className="context-menu-item"
              onClick={() => {
                setOpen(false);
                extraAction.onSelect();
              }}
            >
              <ExtraIcon size={14} aria-hidden="true" />
              <span>{extraAction.label}</span>
            </button>
          )}

          {onDelete && (
            <>
              <div className="context-menu-divider" />
              <button
                type="button"
                role="menuitem"
                className="context-menu-item is-danger"
                onClick={() => {
                  setOpen(false);
                  onDelete();
                }}
              >
                <Trash2 size={14} aria-hidden="true" />
                <span>Delete</span>
              </button>
            </>
          )}
        </div>
      )}
    </>
  );
}
