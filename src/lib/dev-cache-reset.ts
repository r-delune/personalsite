// A production PWA preview can leave an offline worker on the local dev origin.
// This development origin belongs to this site. Remove its offline workers
// and generated CacheStorage entries; leave drafts and other
// browser storage intact. Current documents are never forcibly reloaded.
export async function resetDevelopmentCache() {
  if (!import.meta.env.DEV || !("serviceWorker" in navigator)) return;
  try {
    const registrations = await navigator.serviceWorker.getRegistrations();
    const ours = registrations.filter(
      (registration) => new URL(registration.scope).origin === location.origin,
    );
    await Promise.all(ours.map((registration) => registration.unregister()));
    if ("caches" in window) {
      const names = await caches.keys();
      await Promise.all(names.map((name) => caches.delete(name)));
    }
  } catch (error) {
    console.warn("Could not refresh the local preview cache.", error);
  }
}

void resetDevelopmentCache();
