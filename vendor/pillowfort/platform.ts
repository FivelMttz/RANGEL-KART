/**
 * Vendored subset of @pillowfort/web-kit/platform used by Rangel Kart.
 * (Recovered from the original build; do not edit unless the host contract changes.)
 */

export interface TouchControlsPayload {
  pad?: boolean;
  buttons?: string[];
  [key: string]: unknown;
}

interface PillowfortHost {
  storage?: {
    get?(key: string, defaultValue?: unknown): Promise<unknown> | unknown;
    set?(key: string, value: unknown): Promise<unknown> | unknown;
  };
  gamepad?: {
    setControls?(controls: TouchControlsPayload | null): void;
  };
}

declare global {
  // eslint-disable-next-line no-var
  var pillowfort: PillowfortHost | undefined;
}

  var HOST_STORAGE_TIMEOUT_MS = 2000;
  var timedOutStorages = new WeakSet();
  export function getPillowfort(): PillowfortHost | undefined {
    return globalThis.pillowfort;
  }
  function callHostStorage<T>(storage: object, fn: () => Promise<T> | T): Promise<T> {
    if (timedOutStorages.has(storage)) {
      return Promise.reject(new Error("Host storage timed out"));
    }
    return new Promise((resolve, reject) => {
      let settled = false;
      const timer = setTimeout(() => {
        if (settled) return;
        settled = true;
        timedOutStorages.add(storage);
        console.warn(
          "[web-kit] host storage timed out; falling back to localStorage for this session."
        );
        reject(new Error("Host storage timed out"));
      }, HOST_STORAGE_TIMEOUT_MS);
      Promise.resolve().then(fn).then(
        (value) => {
          clearTimeout(timer);
          if (!settled) {
            settled = true;
            resolve(value);
          }
        },
        (err) => {
          clearTimeout(timer);
          if (!settled) {
            settled = true;
            reject(err);
          }
        }
      );
    });
  }
  function readLocalStorage(key: string, defaultValue: unknown): unknown {
    try {
      const raw = globalThis.localStorage?.getItem(key);
      if (raw === null || raw === undefined) return defaultValue;
      return JSON.parse(raw);
    } catch {
      return defaultValue;
    }
  }
  function writeLocalStorage(key: string, value: unknown): void {
    try {
      if (value === undefined) {
        globalThis.localStorage?.removeItem(key);
        return;
      }
      const serialized = JSON.stringify(value);
      if (serialized !== undefined) {
        globalThis.localStorage?.setItem(key, serialized);
      }
    } catch {
    }
  }
  export async function loadState(key: string, defaultValue: unknown): Promise<unknown> {
    const storage = getPillowfort()?.storage;
    if (storage?.get) {
      try {
        const value = await callHostStorage(
          storage,
          () => storage.get(key, defaultValue)
        );
        return value === null || value === undefined ? defaultValue : value;
      } catch {
      }
    }
    return readLocalStorage(key, defaultValue);
  }
  export async function saveState(key: string, value: unknown): Promise<unknown> {
    const storage = getPillowfort()?.storage;
    if (storage?.set) {
      try {
        return await callHostStorage(storage, () => storage.set(key, value));
      } catch {
      }
    }
    writeLocalStorage(key, value);
    return value;
  }
  export function setTouchControls(controls: TouchControlsPayload | null): void {
    try {
      globalThis.pillowfort?.gamepad?.setControls(controls);
    } catch {
    }
  }
