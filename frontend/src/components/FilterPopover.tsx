import { useEffect, useRef, useState, type ReactNode } from "react";
import { Filter } from "lucide-react";

interface FilterPopoverProps {
  activeCount: number;
  onClear: () => void;
  onApply?: () => void;
  children: ReactNode;
}

export function FilterPopover({
  activeCount,
  onClear,
  onApply,
  children,
}: FilterPopoverProps) {
  const [open, setOpen] = useState(false);
  const [coords, setCoords] = useState<{ top: number; right: number }>({ top: 0, right: 0 });
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;

    function onPointerDown(event: MouseEvent) {
      const target = event.target as Node;
      if (
        panelRef.current &&
        !panelRef.current.contains(target) &&
        triggerRef.current &&
        !triggerRef.current.contains(target)
      ) {
        setOpen(false);
      }
    }

    function onEscape(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }

    window.addEventListener("mousedown", onPointerDown);
    window.addEventListener("keydown", onEscape);
    return () => {
      window.removeEventListener("mousedown", onPointerDown);
      window.removeEventListener("keydown", onEscape);
    };
  }, [open]);

  function togglePopover() {
    if (open) {
      setOpen(false);
      return;
    }
    const rect = triggerRef.current?.getBoundingClientRect();
    if (rect) {
      setCoords({
        top: rect.bottom + 8,
        right: Math.max(12, window.innerWidth - rect.right),
      });
    }
    setOpen(true);
  }

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        className={`btn btn-tinted ${activeCount > 0 ? "is-filter-active" : ""}`}
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={togglePopover}
      >
        <Filter size={15} aria-hidden="true" />
        <span>Filters</span>
        {activeCount > 0 && <span className="filter-count">{activeCount}</span>}
      </button>

      {open && (
        <div
          ref={panelRef}
          role="dialog"
          aria-label="Filter by"
          className="filter-popover"
          style={{ top: `${coords.top}px`, right: `${coords.right}px` }}
        >
          <p className="filter-popover-title">Filter by</p>
          <div className="filter-popover-grid">{children}</div>
          <div className="filter-popover-actions">
            <button
              type="button"
              className="btn btn-tinted"
              onClick={() => {
                onClear();
                setOpen(false);
              }}
            >
              Clear
            </button>
            <button
              type="button"
              className="btn btn-prominent"
              onClick={() => {
                onApply?.();
                setOpen(false);
              }}
            >
              Filter
            </button>
          </div>
        </div>
      )}
    </>
  );
}
