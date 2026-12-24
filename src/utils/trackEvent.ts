declare global {
  interface Window {
    umami?: {
      track: (
        eventName: string,
        eventData?: Record<string, string | number>
      ) => void;
    };
  }
}

export function trackEvent(
  eventName: string,
  eventData?: Record<string, string | number>
) {
  if (typeof window !== "undefined" && window.umami?.track) {
    window.umami.track(eventName, eventData);
  }
}
