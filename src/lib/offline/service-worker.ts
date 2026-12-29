/** The running service worker, up to date, or undefined without one. */
export async function startServiceWorker() {
  // In development, saved files would hide the changes being made.
  if (process.env.NODE_ENV !== "production") return;
  if (!("serviceWorker" in navigator)) return;
  const registration = await navigator.serviceWorker.register("/sw.js", {
    updateViaCache: "none",
  });
  await navigator.serviceWorker.ready;
  const next = registration.installing ?? registration.waiting;
  if (next)
    await new Promise<void>((resolve) => {
      const check = () => {
        if (next.state === "activated" || next.state === "redundant") resolve();
      };
      next.addEventListener("statechange", check);
      check();
    });
  return registration.active ?? undefined;
}
