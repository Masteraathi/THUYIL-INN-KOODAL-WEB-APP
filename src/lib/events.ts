type Listener = (event: { type: string; payload: unknown; timestamp: string }) => void;

const globalForEvents = globalThis as unknown as {
  __hostelSseListeners?: Set<Listener>;
};

const listeners: Set<Listener> =
  globalForEvents.__hostelSseListeners ?? new Set<Listener>();
globalForEvents.__hostelSseListeners = listeners;

export function subscribeHostelEvents(listener: Listener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function publishHostelEvent(type: string, payload: unknown): void {
  const event = {
    type,
    payload,
    timestamp: new Date().toISOString(),
  };
  for (const listener of listeners) {
    try {
      listener(event);
    } catch {
      // Ignore closed stream listeners
    }
  }
}
