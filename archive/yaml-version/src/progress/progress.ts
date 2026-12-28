export type Progress = { done: readonly string[]; last: string | null };

const STORAGE_KEY = 'system-design-progress';
export const EMPTY_PROGRESS: Progress = { done: [], last: null };

export function parseProgress(raw: string | null): Progress {
  if (!raw) return EMPTY_PROGRESS;
  try {
    const value: unknown = JSON.parse(raw);
    if (typeof value !== 'object' || value === null) return EMPTY_PROGRESS;
    const { done, last } = value as Record<string, unknown>;
    return {
      done: Array.isArray(done) ? done.filter((slug) => typeof slug === 'string') : [],
      last: typeof last === 'string' ? last : null,
    };
  } catch {
    return EMPTY_PROGRESS;
  }
}

export const toggleDone = (progress: Progress, slug: string): Progress => ({
  ...progress,
  done: progress.done.includes(slug) ? progress.done.filter((item) => item !== slug) : [...progress.done, slug],
});

const listeners = new Set<() => void>();
let current: Progress | null = null;

function read(): string | null {
  try {
    return localStorage.getItem(STORAGE_KEY);
  } catch {
    return null; // сховище вимкнено: прогрес живе до закриття вкладки
  }
}

export const getProgress = (): Progress => (current ??= parseProgress(read()));

export function updateProgress(change: (progress: Progress) => Progress) {
  current = change(getProgress());
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(current));
  } catch {
    // див. read()
  }
  listeners.forEach((notify) => notify());
}

export function subscribeToProgress(listener: () => void) {
  const onStorage = (event: StorageEvent) => {
    if (event.key !== STORAGE_KEY) return;
    current = null; // змінила інша вкладка
    listener();
  };
  listeners.add(listener);
  window.addEventListener('storage', onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener('storage', onStorage);
  };
}
