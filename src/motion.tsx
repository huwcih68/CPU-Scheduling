import {
  createContext,
  useContext,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import type { ReactNode } from "react";
import {
  animate,
  AnimatePresence,
  motion,
  MotionConfig,
  useReducedMotion,
} from "motion/react";
import { ChevronDown } from "lucide-react";

export const motionTokens = {
  cpuFlight: 0.35,
  completion: 0.25,
  micro: 0.14,
  control: 0.2,
  layout: 0.32,
  page: 0.3,
  movement: 0.48,
  stagger: 0.045,
} as const;
export const spring = {
  type: "spring",
  stiffness: 340,
  damping: 34,
  mass: 0.85,
} as const;
export const pageTransition = {
  initial: { opacity: 0, y: 12, scale: 0.992 },
  animate: { opacity: 1, y: 0, scale: 1 },
  exit: { opacity: 0, y: -8, scale: 0.992 },
};
const Timing = createContext({ instant: false, speed: 1 });
export function MotionScope({
  instant = false,
  speed = 1,
  children,
}: {
  instant?: boolean;
  speed?: number;
  children: ReactNode;
}) {
  const reduced = useReducedMotion();
  const timing = useMemo(
    () => ({ instant: instant || !!reduced, speed }),
    [instant, reduced, speed],
  );
  const transition = useMemo(
    () =>
      timing.instant
        ? { duration: 0 }
        : { ...spring, visualDuration: motionTokens.movement / speed },
    [timing.instant, speed],
  );
  return (
    <Timing.Provider value={timing}>
      <MotionConfig reducedMotion="user" transition={transition}>
        {children}
      </MotionConfig>
    </Timing.Provider>
  );
}
export function useMotionTiming() {
  return useContext(Timing);
}
export function Counter({
  value,
  digits = 0,
  live = false,
}: {
  value: number;
  digits?: number;
  live?: boolean;
}) {
  const ref = useRef<HTMLSpanElement>(null),
    previous = useRef(value);
  const { instant, speed } = useMotionTiming();
  useEffect(() => {
    const from = previous.current;
    if (!ref.current) return;
    const format = (n: number) => {
      previous.current = n;
      if (ref.current) ref.current.textContent = n.toFixed(digits);
    };
    if (instant || live) {
      format(value);
      return;
    }
    const animation = animate(from, value, {
      duration: motionTokens.control / speed,
      ease: "easeOut",
      onUpdate: format,
    });
    return () => animation.stop();
  }, [value, digits, instant, speed, live]);
  return (
    <span className="animated-number" ref={ref}>
      {previous.current.toFixed(digits)}
    </span>
  );
}
export function AnimatedValue({ value }: { value: string }) {
  const match = value.match(/^(-?\d+(?:\.\d+)?)(.*)$/);
  return match ? (
    <>
      <Counter
        value={Number(match[1])}
        digits={match[1].split(".")[1]?.length ?? 0}
      />
      {match[2]}
    </>
  ) : (
    <>{value}</>
  );
}
export function Disclosure({
  title,
  children,
  className = "",
  defaultOpen = false,
}: {
  title: ReactNode;
  children: ReactNode;
  className?: string;
  defaultOpen?: boolean;
}) {
  const { instant } = useMotionTiming();
  const [open, setOpen] = useState(defaultOpen);
  const id = useId();
  return (
    <motion.div layout className={className + " disclosure"}>
      <button
        className="disclosure-trigger"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen((v) => !v)}
      >
        {title}
        <motion.span animate={{ rotate: open ? 180 : 0 }}>
          <ChevronDown size={16} />
        </motion.span>
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            id={id}
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="disclosure-content"
            transition={{
              duration: instant ? 0 : motionTokens.layout,
              ease: [0.22, 1, 0.36, 1],
            }}
          >
            <div>{children}</div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
