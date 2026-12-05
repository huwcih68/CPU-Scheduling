import { createPortal } from "react-dom";
import { Children, isValidElement, useEffect, useRef, useState } from "react";
import type {
  InputHTMLAttributes,
  SelectHTMLAttributes,
  ReactElement,
} from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Check } from "lucide-react";
import { motionTokens, spring } from "./motion";

export function MotionCheckbox(props: InputHTMLAttributes<HTMLInputElement>) {
  const reduced = useReducedMotion();
  return (
    <span className="motion-checkbox">
      <input {...props} type="checkbox" />
      <svg viewBox="0 0 20 20" aria-hidden="true">
        <motion.path
          d="m4 10 4 4 8-8"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          initial={false}
          animate={{
            pathLength: props.checked ? 1 : 0,
            opacity: props.checked ? 1 : 0,
          }}
          transition={{ duration: reduced ? 0 : motionTokens.micro }}
        />
      </svg>
    </span>
  );
}

/** Retain the native select for forms, keyboard input and touch OS pickers.
 * Desktop pointers get an interruptible, animated listbox. */
export function Select({
  children,
  ...props
}: SelectHTMLAttributes<HTMLSelectElement>) {
  const [open, setOpen] = useState(false),
    [active, setActive] = useState(0);
  const root = useRef<HTMLSpanElement>(null),
    native = useRef<HTMLSelectElement>(null),
    menu = useRef<HTMLSpanElement>(null);
  const [position, setPosition] = useState({ left: 0, top: 0, width: 180 });
  const reduced = useReducedMotion();
  const choices = Children.toArray(children).filter(
    isValidElement,
  ) as ReactElement<{
    value?: string | number;
    children?: string;
    disabled?: boolean;
  }>[];
  useEffect(() => {
    if (!open) return;
    const close = (e: PointerEvent) => {
      if (
        !root.current?.contains(e.target as Node) &&
        !menu.current?.contains(e.target as Node)
      )
        setOpen(false);
    };
    const closeOnScroll = (e: Event) => {
      if (!menu.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", close);
    window.addEventListener("resize", closeOnScroll);
    window.addEventListener("scroll", closeOnScroll, true);
    return () => {
      document.removeEventListener("pointerdown", close);
      window.removeEventListener("resize", closeOnScroll);
      window.removeEventListener("scroll", closeOnScroll, true);
    };
  }, [open]);
  const choose = (index: number) => {
    const item = choices[index];
    if (!item || item.props.disabled) return;
    if (native.current) {
      native.current.value = String(
        item.props.value ?? item.props.children ?? "",
      );
      native.current.dispatchEvent(new Event("change", { bubbles: true }));
      native.current.focus();
    }
    setOpen(false);
  };
  return (
    <span ref={root} className="motion-select">
      <select
        {...props}
        ref={native}
        aria-expanded={open}
        onBlur={(e) => {
          props.onBlur?.(e);
          if (
            !menu.current?.contains(e.relatedTarget) &&
            !root.current?.contains(e.relatedTarget)
          )
            setOpen(false);
        }}
        onMouseDown={(e) => {
          props.onMouseDown?.(e);
          if (!props.disabled && matchMedia("(pointer:fine)").matches) {
            e.preventDefault();
            native.current?.focus();
            setActive(
              Math.max(
                0,
                choices.findIndex(
                  (item) =>
                    String(item.props.value ?? item.props.children) ===
                    String(props.value),
                ),
              ),
            );
            const r = e.currentTarget.getBoundingClientRect(),
              width = Math.min(Math.max(r.width, 180), innerWidth - 16),
              height = Math.min(300, choices.length * 44 + 12);
            setPosition({
              left: Math.max(8, Math.min(r.left, innerWidth - width - 8)),
              top:
                innerHeight - r.bottom < 160
                  ? Math.max(8, r.top - height - 6)
                  : r.bottom + 6,
              width,
            });
            setOpen((v) => !v);
          }
        }}
        onKeyDown={(e) => {
          props.onKeyDown?.(e);
          if (e.key === "Escape") {
            e.preventDefault();
            setOpen(false);
          } else if (
            open &&
            ["ArrowDown", "ArrowUp", "Enter", " "].includes(e.key)
          ) {
            e.preventDefault();
            if (e.key === "Enter" || e.key === " ") choose(active);
            else
              setActive(
                (i) =>
                  (i + (e.key === "ArrowDown" ? 1 : -1) + choices.length) %
                  choices.length,
              );
          }
        }}
      >
        {children}
      </select>
      {createPortal(
        <AnimatePresence>
          {open && (
            <motion.span
              ref={menu}
              style={{ position: "fixed", ...position }}
              role="listbox"
              className="select-options select-portal"
              initial={{ opacity: 0, y: -4, scaleY: 0.96 }}
              animate={{ opacity: 1, y: 0, scaleY: 1 }}
              exit={{ opacity: 0, y: -4, scaleY: 0.96 }}
              transition={{ duration: reduced ? 0 : motionTokens.control }}
            >
              {choices.map((item, i) => (
                <motion.button
                  type="button"
                  role="option"
                  aria-selected={
                    String(item.props.value ?? item.props.children) ===
                    String(props.value)
                  }
                  key={i}
                  disabled={item.props.disabled}
                  className={active === i ? "focused" : ""}
                  onMouseEnter={() => setActive(i)}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => choose(i)}
                  initial={{ opacity: 0, x: -4 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={
                    reduced
                      ? { duration: 0 }
                      : { ...spring, delay: i * motionTokens.stagger }
                  }
                >
                  <span>{item.props.children}</span>
                  {String(item.props.value ?? item.props.children) ===
                    String(props.value) && <Check size={14} />}
                </motion.button>
              ))}
            </motion.span>
          )}
        </AnimatePresence>,
        document.body,
      )}
    </span>
  );
}
