import { afterEach, expect, mock, test } from 'bun:test';
import { Window } from 'happy-dom';
import { createGoogleWebSignIn } from '../googleWeb.web';

const originalWindow = Object.getOwnPropertyDescriptor(globalThis, 'window');
const options = { webClientId: 'web-client' };
let browser: Window | undefined;

function openBrowser() {
  const window = new Window({ url: 'https://example.com' });
  const append = window.document.head.append.bind(window.document.head);
  window.document.head.append = (...nodes) => {
    // Tests dispatch the provider script events explicitly.
    for (const node of nodes) if (node instanceof window.HTMLScriptElement) node.type = 'text/plain';
    append(...nodes);
  };
  browser = window;
  Object.defineProperty(globalThis, 'window', { configurable: true, value: window });
  return window;
}

function installGoogle(window: Window) {
  const requests: {
    callback(response: { access_token?: string; error?: string }): void;
    error_callback(error: { type: string }): void;
  }[] = [];
  const requestAccessToken = mock(() => {});
  const initTokenClient = mock((config: (typeof requests)[number]) => {
    requests.push(config);
    return { requestAccessToken };
  });
  Object.assign(window, { google: { accounts: { oauth2: { initTokenClient } } } });
  return { requests, requestAccessToken, initTokenClient };
}

afterEach(() => {
  browser?.close();
  browser = undefined;
  if (originalWindow) Object.defineProperty(globalThis, 'window', originalWindow);
  else Reflect.deleteProperty(globalThis, 'window');
});

test('preparation requires a browser and shares the provider script across callers', async () => {
  Reflect.deleteProperty(globalThis, 'window');
  await expect(createGoogleWebSignIn(options)).rejects.toThrow('requires a browser');
  const window = openBrowser();
  const first = createGoogleWebSignIn(options);
  const second = createGoogleWebSignIn(options);
  const scripts = window.document.querySelectorAll('script');
  expect(scripts).toHaveLength(1);
  expect(scripts[0]!.src).toBe('https://accounts.google.com/gsi/client');
  const { initTokenClient } = installGoogle(window);
  scripts[0]!.dispatchEvent(new window.Event('load'));
  for (const client of await Promise.all([first, second])) client.dispose();
  expect(initTokenClient).not.toHaveBeenCalled();
});

test('a failed provider script can be loaded again', async () => {
  const window = openBrowser();
  const first = createGoogleWebSignIn(options);
  window.document.querySelector('script')!.dispatchEvent(new window.Event('error'));
  await expect(first).rejects.toThrow('Google sign-in could not load');
  expect(window.document.querySelector('script')).toBeNull();
  const retry = createGoogleWebSignIn(options);
  installGoogle(window);
  window.document.querySelector('script')!.dispatchEvent(new window.Event('load'));
  (await retry).dispose();
});

test('opens synchronously on request and isolates cancelled or disposed attempts', async () => {
  const { requests, requestAccessToken, initTokenClient } = installGoogle(openBrowser());
  const client = await createGoogleWebSignIn(options);
  const first = client.signIn();
  expect(requestAccessToken).toHaveBeenCalledTimes(1);
  expect(initTokenClient.mock.calls[0]?.[0]).toMatchObject({
    client_id: 'web-client',
    scope: 'profile openid email',
    prompt: 'select_account',
    include_granted_scopes: false
  });
  await expect(client.signIn()).rejects.toThrow('already in progress');
  requests[0]!.error_callback({ type: 'popup_closed' });
  expect(await first).toEqual({ status: 'cancelled' });

  const retry = client.signIn();
  requests[0]!.callback({ access_token: 'late-token' });
  requests[1]!.callback({ access_token: 'new-token' });
  expect(await retry).toEqual({ status: 'success', accessToken: 'new-token' });

  const disposed = client.signIn();
  client.dispose();
  requests[2]!.callback({ access_token: 'ignored-token' });
  expect(await disposed).toEqual({ status: 'cancelled' });
  await expect(client.signIn()).rejects.toThrow('has been released');
});

test('reports blocked popups and invalid OAuth responses, then allows a retry', async () => {
  const { requests } = installGoogle(openBrowser());
  const client = await createGoogleWebSignIn(options);
  const blocked = client.signIn();
  requests[0]!.error_callback({ type: 'popup_failed_to_open' });
  await expect(blocked).rejects.toThrow('Allow popups');
  const invalid = client.signIn();
  requests[1]!.callback({ error: 'invalid_request', access_token: 'ignored' });
  await expect(invalid).rejects.toThrow('was not completed');
  const denied = client.signIn();
  requests[2]!.callback({ error: 'access_denied' });
  expect(await denied).toEqual({ status: 'cancelled' });
});
