import { useStore } from "@nanostores/preact";
import { useEffect, useRef, useState } from "preact/hooks";
import { $toasts, dismissToast } from "../../lib/toast";
import type { ToastEntry } from "../../lib/listening-state";
function Message({ entry }: { entry: ToastEntry }) {
  const timer = useRef(0),
    remaining = useRef(4000),
    started = useRef(0);
  const stop = () => {
    clearTimeout(timer.current);
    remaining.current = Math.max(
      0,
      remaining.current - (performance.now() - started.current),
    );
  };
  const start = () => {
    clearTimeout(timer.current);
    started.current = performance.now();
    if (entry.tone !== "error")
      timer.current = window.setTimeout(
        () => dismissToast(entry.id),
        remaining.current,
      );
  };
  useEffect(() => {
    remaining.current = 4000;
    start();
    return () => clearTimeout(timer.current);
  }, [entry]);
  const down = useRef(0);
  return (
    <div
      class="toast"
      role={entry.tone === "error" ? "alert" : "status"}
      onMouseEnter={stop}
      onMouseLeave={start}
      onFocus={stop}
      onBlur={start}
      onTouchStart={(e) => (down.current = e.touches[0].clientX)}
      onTouchEnd={(e) => {
        if (Math.abs(e.changedTouches[0].clientX - down.current) > 60)
          dismissToast(entry.id);
      }}
    >
      <span>{entry.text}</span>
      {entry.action && (
        <button
          onClick={() => {
            entry.action!.run();
            dismissToast(entry.id);
          }}
        >
          {entry.action.label}
        </button>
      )}
      <button
        aria-label="Dismiss notification"
        onClick={() => dismissToast(entry.id)}
      >
        ×
      </button>
    </div>
  );
}
export default function ToastHost() {
  const entries = useStore($toasts);
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  return (
    <div class="toast-host" data-no-sky>
      {mounted && entries.slice(-2).map((entry) => (
        <Message key={entry.id} entry={entry} />
      ))}
    </div>
  );
}
