import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
} from "react";
import { ChevronDown, GraduationCap, Search } from "lucide-react";

type CollegeOption = { id: number; name: string; slug: string };

export default function CollegePicker({
  colleges,
  value,
  onChange,
  disabled = false,
  placeholder = "Choose a college",
  id,
  ariaLabel = "Choose a college",
}: {
  colleges: CollegeOption[];
  value: string;
  onChange: (slug: string) => void;
  disabled?: boolean;
  placeholder?: string;
  id?: string;
  ariaLabel?: string;
}) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const listboxId = useId();
  const selected = colleges.find(college => college.slug === value);
  const filtered = useMemo(() => {
    const needle = search.trim().toLocaleLowerCase();
    if (!needle) return colleges;
    return colleges.filter(college =>
      college.name.toLocaleLowerCase().includes(needle)
    );
  }, [colleges, search]);

  useEffect(() => {
    if (!open) return;
    const closeOnOutsidePointer = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) {
        setOpen(false);
        setSearch("");
      }
    };
    document.addEventListener("pointerdown", closeOnOutsidePointer);
    return () =>
      document.removeEventListener("pointerdown", closeOnOutsidePointer);
  }, [open]);

  function handleMenuKeyDown(event: ReactKeyboardEvent<HTMLDivElement>) {
    if (event.key === "Escape") {
      event.preventDefault();
      setOpen(false);
      setSearch("");
      triggerRef.current?.focus();
      return;
    }
    if (!["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key))
      return;
    const options = Array.from(
      event.currentTarget.querySelectorAll<HTMLButtonElement>(
        '[role="option"]'
      )
    );
    if (!options.length) return;
    event.preventDefault();
    const activeIndex = options.indexOf(
      document.activeElement as HTMLButtonElement
    );
    const nextIndex =
      event.key === "Home"
        ? 0
        : event.key === "End"
          ? options.length - 1
          : event.key === "ArrowDown"
            ? activeIndex < 0
              ? 0
              : (activeIndex + 1) % options.length
            : activeIndex < 0
              ? options.length - 1
              : (activeIndex - 1 + options.length) % options.length;
    options[nextIndex]?.focus();
  }

  return (
    <div
      ref={rootRef}
      className={`college-picker ${open ? "is-open" : ""}`}
    >
      <button
        type="button"
        ref={triggerRef}
        id={id}
        className="college-picker-trigger"
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-controls={open ? listboxId : undefined}
        aria-expanded={open}
        onClick={() => {
          if (disabled) return;
          setOpen(value => !value);
          if (open) setSearch("");
        }}
        disabled={disabled}
      >
        <GraduationCap size={16} />
        <span>{selected?.name ?? placeholder}</span>
        <ChevronDown size={15} className="college-picker-chevron" />
      </button>
      {open && (
        <div className="college-picker-menu" onKeyDown={handleMenuKeyDown}>
          <label className="college-picker-search">
            <Search size={15} />
            <input
              autoFocus
              value={search}
              onChange={event => setSearch(event.target.value)}
              placeholder="Search Pune colleges…"
              aria-label="Search colleges"
            />
          </label>
          <div
            id={listboxId}
            className="college-picker-options"
            role="listbox"
            aria-label="Available colleges"
          >
            {filtered.map(college => (
              <button
                type="button"
                role="option"
                aria-selected={college.slug === value}
                className={`college-picker-option ${college.slug === value ? "selected" : ""}`}
                key={college.id}
                onClick={() => {
                  onChange(college.slug);
                  setSearch("");
                  setOpen(false);
                  triggerRef.current?.focus();
                }}
              >
                <span>{college.name}</span>
                {college.slug === value && (
                  <span className="college-option-check">Selected</span>
                )}
              </button>
            ))}
            {!colleges.length && (
              <p className="college-picker-empty">
                No Pune colleges are loaded yet. Please refresh shortly or
                contact the CampusFix administrator.
              </p>
            )}
            {!!colleges.length && !filtered.length && (
              <p className="college-picker-empty">
                No matching college. Try a shorter search.
              </p>
            )}
          </div>
          <div className="college-picker-footer">
            {search
              ? `${filtered.length.toLocaleString()} matching colleges`
              : `${colleges.length.toLocaleString()} colleges available`}
          </div>
        </div>
      )}
    </div>
  );
}
