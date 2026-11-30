const STORAGE_KEY_PIN_TOKEN = 'bidv_app_pin_token_v1';
export const APP_PIN_STATUS_CHANGED_EVENT = 'bidv-app-pin-status-changed';

export function getStoredPinToken(): string {
  try {
    return window.sessionStorage.getItem(STORAGE_KEY_PIN_TOKEN) || '';
  } catch {
    return '';
  }
}

export function setStoredPinToken(token: string): void {
  try {
    if (token) {
      window.sessionStorage.setItem(STORAGE_KEY_PIN_TOKEN, token);
    } else {
      window.sessionStorage.removeItem(STORAGE_KEY_PIN_TOKEN);
    }
    window.dispatchEvent(new CustomEvent(APP_PIN_STATUS_CHANGED_EVENT));
  } catch {
    // ignore storage errors
  }
}

let interceptorInstalled = false;

/**
 * Automatically injects X-App-Pin header for all /api/* requests
 * when APP_ACCESS_PIN protection is active.
 */
export function installAuthFetchInterceptor(): void {
  if (interceptorInstalled || typeof window === 'undefined') return;
  interceptorInstalled = true;
  const nativeFetch = window.fetch.bind(window);

  window.fetch = async (
    input: RequestInfo | URL,
    init?: RequestInit
  ): Promise<Response> => {
    const urlStr =
      typeof input === 'string'
        ? input
        : input instanceof URL
        ? input.toString()
        : input.url;

    if (urlStr.startsWith('/api/')) {
      const token = getStoredPinToken();
      if (token) {
        const headers = new Headers(
          init?.headers || (input instanceof Request ? input.headers : undefined)
        );
        if (!headers.has('X-App-Pin')) {
          headers.set('X-App-Pin', token);
        }
        return nativeFetch(input, { ...init, headers });
      }
    }

    return nativeFetch(input, init);
  };
}
