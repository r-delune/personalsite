type InstallPrompt = Event & {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: string }>;
};
import { $player } from "./player";
let bound = false;
export function bindPWA() {
  if (bound || !document.querySelector('meta[name="pwa-enabled"]')) return;
  bound = true;
  let prompt: InstallPrompt | null = null;
  let waiting = false;
  let help = false;
  const standalone = matchMedia("(display-mode: standalone)");
  const isIOS =
    /iPad|iPhone|iPod/.test(navigator.userAgent) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const installed = () =>
    standalone.matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone;
  function sync() {
    document
      .querySelectorAll<HTMLButtonElement>("[data-pwa-install]")
      .forEach((button) => {
        button.hidden = !!installed() || (!prompt && !isIOS);
      });
    document
      .querySelectorAll<HTMLElement>("[data-pwa-status]")
      .forEach((status) => {
        const message = !navigator.onLine
          ? "Offline · music needs a connection"
          : help
            ? "Open Share, then choose Add to Home Screen."
            : waiting
              ? "Update ready. It loads when nothing is playing."
              : "";
        status.hidden = !message;
        status.textContent = message;
      });
  }
  addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault();
    prompt = event as InstallPrompt;
    sync();
  });
  addEventListener("appinstalled", () => {
    prompt = null;
    help = false;
    sync();
  });
  standalone.addEventListener("change", sync);
  addEventListener("online", sync);
  addEventListener("offline", sync);
  document.addEventListener("astro:page-load", sync);
  document.addEventListener("click", async (event) => {
    if (!(event.target as Element).closest?.("[data-pwa-install]")) return;
    if (prompt) {
      const current = prompt;
      prompt = null;
      sync();
      await current.prompt();
      await current.userChoice;
    } else {
      help = !help;
    }
    sync();
  });
  if ("serviceWorker" in navigator) {
    void navigator.serviceWorker
      .register("/sw.js", { scope: "/", updateViaCache: "none" })
      .then((registration) => {
        // Swap to a new build only when nothing is playing: on load, on the
        // next page change, or when playback stops. The page reloads once.
        let reloading = false;
        const hadController = !!navigator.serviceWorker.controller;
        navigator.serviceWorker.addEventListener("controllerchange", () => {
          if (!hadController || reloading) return;
          reloading = true;
          location.reload();
        });
        const apply = () => {
          const player = $player.get();
          if (registration.waiting && !player.playing && !player.pending)
            registration.waiting.postMessage({ type: "SKIP_WAITING" });
        };
        document.addEventListener("astro:page-load", apply);
        $player.subscribe((player) => { if (!player.playing && !player.pending) apply(); });
        waiting = !!registration.waiting;
        apply();
        sync();
        registration.addEventListener("updatefound", () => {
          const worker = registration.installing;
          worker?.addEventListener("statechange", () => {
            waiting = !!registration.waiting;
            if (worker.state === "installed" && document.visibilityState === "hidden") apply();
            sync();
          });
        });
      })
      .catch((error) => console.warn("Offline browsing unavailable.", error));
  }
  sync();
}
