import type { GoogleWebSignIn, GoogleWebSignInOptions, GoogleWebSignInResult } from './index';

const scriptUrl = 'https://accounts.google.com/gsi/client';
const cancelled = { status: 'cancelled' } as const;

interface GoogleOAuth {
  initTokenClient(options: {
    client_id: string;
    scope: string;
    prompt: 'select_account';
    include_granted_scopes: false;
    callback(response: { access_token?: string; error?: string }): void;
    error_callback(error: { type: string }): void;
  }): { requestAccessToken(): void };
}

type GoogleWindow = Window & { google?: { accounts?: { oauth2?: GoogleOAuth } } };
let loading: Promise<GoogleOAuth> | undefined;

function loadGoogle(browser: GoogleWindow): Promise<GoogleOAuth> {
  const sdk = browser.google?.accounts?.oauth2;
  if (sdk?.initTokenClient) return Promise.resolve(sdk);
  return (loading ??= new Promise<GoogleOAuth>((resolve, reject) => {
    const document = browser.document;
    const existing = document.querySelector<HTMLScriptElement>(`script[src="${scriptUrl}"]`);
    const script = existing ?? document.createElement('script');
    const timer = setTimeout(failed, 15_000);

    function cleanup() {
      clearTimeout(timer);
      script.removeEventListener('load', loaded);
      script.removeEventListener('error', failed);
    }

    function loaded() {
      const oauth = browser.google?.accounts?.oauth2;
      if (!oauth?.initTokenClient) {
        failed();
        return;
      }
      cleanup();
      resolve(oauth);
    }

    function failed() {
      cleanup();
      if (!existing) script.remove();
      reject(new Error('Google sign-in could not load. Check your connection and try again.'));
    }

    script.addEventListener('load', loaded);
    script.addEventListener('error', failed);
    if (!existing) {
      script.src = scriptUrl;
      script.async = true;
      document.head.append(script);
    }
  }).finally(() => {
    loading = undefined;
  }));
}

export async function createGoogleWebSignIn(options: GoogleWebSignInOptions): Promise<GoogleWebSignIn> {
  if (typeof window === 'undefined' || !window.document) throw new Error('The Google token popup requires a browser.');
  const clientId = options.webClientId.trim();
  if (!clientId) throw new Error('A Google web client ID is required.');
  const scope = (options.scopes ?? ['profile', 'openid', 'email']).join(' ').trim();
  if (!scope) throw new Error('At least one Google OAuth scope is required.');
  const google = await loadGoogle(window);
  let disposed = false;
  let pending: ((result: GoogleWebSignInResult | Error) => void) | undefined;

  return {
    async signIn() {
      if (disposed) throw new Error('This Google sign-in client has been released.');
      if (pending) throw new Error('A sign-in request is already in progress.');
      return new Promise<GoogleWebSignInResult>((resolve, reject) => {
        function finish(result: GoogleWebSignInResult | Error) {
          if (pending !== finish) return;
          pending = undefined;
          if (result instanceof Error) reject(result);
          else resolve(result);
        }

        pending = finish;
        try {
          google
            .initTokenClient({
              client_id: clientId,
              scope,
              prompt: 'select_account',
              include_granted_scopes: false,
              callback: ({ access_token: token, error }) => {
                if (error === 'access_denied') finish(cancelled);
                else if (error || !token) finish(new Error('Google sign-in was not completed. Please try again.'));
                else finish({ status: 'success', accessToken: token });
              },
              error_callback: ({ type }) => {
                if (type === 'popup_closed') finish(cancelled);
                else if (type === 'popup_failed_to_open') finish(new Error('Google sign-in could not open. Allow popups and try again.'));
                else finish(new Error('Google sign-in was not completed. Please try again.'));
              }
            })
            .requestAccessToken();
        } catch {
          finish(new Error('Google sign-in could not open. Please try again.'));
        }
      });
    },
    dispose() {
      disposed = true;
      pending?.(cancelled);
    }
  };
}
