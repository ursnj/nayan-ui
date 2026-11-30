import { beforeEach, expect, mock, test } from 'bun:test';
import type { AppleNativeSignInOptions, AppleNativeSignInResult, GoogleNativeSignInOptions, GoogleNativeSignInResult } from '../index';
import * as web from '../identity.web';

const platform = { OS: 'android' };
const signInWithGoogle = mock(async (_options: GoogleNativeSignInOptions): Promise<GoogleNativeSignInResult> => ({
  status: 'success',
  idToken: 'google-token'
}));
const signInWithApple = mock(async (_options: AppleNativeSignInOptions): Promise<AppleNativeSignInResult> => ({
  status: 'success',
  identityToken: 'apple-token',
  givenName: 'Ada'
}));
const native = { signInWithGoogle, signInWithApple };
const appRequest = mock(async (_command: string): Promise<string> => JSON.stringify({ status: 'cancelled' }));
const hasNativeAuth = mock((_provider: string) => true);
const engine: { hasNativeAuth?: typeof hasNativeAuth; appRequest: typeof appRequest } = { hasNativeAuth, appRequest };
const requestAuth = mock(async (_command: string) => JSON.stringify({ ok: true, value: { status: 'success', code: 'oauth-code' } }));
mock.module('react-native', () => ({ NativeModules: { NayanNativeAuth: native }, Platform: platform }));
mock.module('../../native/NativeNayanEngine', () => ({ default: engine }));
mock.module('../bridge', () => ({ requestAuth }));

const { auth } = await import('../index');
beforeEach(() => {
  engine.hasNativeAuth = hasNativeAuth;
  appRequest.mockClear();
});

test('Google passes the client IDs to the native bridge and surfaces cancellation and failures', async () => {
  platform.OS = 'android';
  const options = { webClientId: 'web-client', iosClientId: 'ios-client' };
  expect(auth.isNativeSignInAvailable('google')).toBe(true);
  await expect(auth.signInWithGoogle({ webClientId: ' ' })).rejects.toThrow('A Google web client ID is required.');
  expect(appRequest).not.toHaveBeenCalled();
  appRequest.mockResolvedValueOnce(JSON.stringify({ status: 'success', idToken: 'google-token' }));
  expect(await auth.signInWithGoogle(options)).toEqual({ status: 'success', idToken: 'google-token' });
  expect(appRequest).toHaveBeenCalledWith(JSON.stringify({ action: 'auth.google', options }));

  expect(await auth.signInWithGoogle(options)).toEqual({ status: 'cancelled' });
  appRequest.mockResolvedValueOnce(JSON.stringify({ code: 'ERR_SIGN_IN_IN_PROGRESS', message: 'Sign-in in progress' }));
  await expect(auth.signInWithGoogle(options)).rejects.toMatchObject({ code: 'ERR_SIGN_IN_IN_PROGRESS', message: 'Sign-in in progress' });
  expect(await auth.signInWithGoogle(options)).toEqual({ status: 'cancelled' });
});

test('Apple requires an iOS bridge and passes through the nonce and first-sign-in name', async () => {
  const options = { nonce: 'fresh-nonce' };
  platform.OS = 'android';
  expect(auth.isNativeSignInAvailable('apple')).toBe(false);
  await expect(auth.signInWithApple(options)).rejects.toThrow('requires an iOS app build');
  platform.OS = 'ios';
  expect(auth.isNativeSignInAvailable('apple')).toBe(true);
  expect(auth.isNativeSignInAvailable('google')).toBe(true);
  await expect(auth.signInWithApple({ nonce: '' })).rejects.toThrow('An Apple sign-in nonce is required.');
  expect(appRequest).not.toHaveBeenCalled();
  appRequest.mockResolvedValueOnce(JSON.stringify({ status: 'success', identityToken: 'apple-token', givenName: 'Ada' }));
  expect(await auth.signInWithApple(options)).toEqual({ status: 'success', identityToken: 'apple-token', givenName: 'Ada' });
  expect(appRequest).toHaveBeenCalledWith(JSON.stringify({ action: 'auth.apple', options }));
  expect(await auth.signInWithApple(options)).toEqual({ status: 'cancelled' });
});

test('existing app builds can use their original native bridge', async () => {
  platform.OS = 'ios';
  engine.hasNativeAuth = undefined;
  await expect(auth.signInWithGoogle({ webClientId: 'web-client' })).resolves.toEqual({ status: 'success', idToken: 'google-token' });
  await expect(auth.signInWithApple({ nonce: 'fresh-nonce' })).resolves.toEqual({
    status: 'success',
    identityToken: 'apple-token',
    givenName: 'Ada'
  });
  expect(signInWithGoogle).toHaveBeenCalledWith({ webClientId: 'web-client' });
  expect(signInWithApple).toHaveBeenCalledWith({ nonce: 'fresh-nonce' });
  expect(appRequest).not.toHaveBeenCalled();
});

test('a current build with auth disabled reports no provider', async () => {
  platform.OS = 'ios';
  hasNativeAuth.mockReturnValueOnce(false).mockReturnValueOnce(false);
  expect(auth.isNativeSignInAvailable('google')).toBe(false);
  await expect(auth.signInWithApple({ nonce: 'fresh-nonce' })).rejects.toThrow('with the auth feature enabled');
  expect(appRequest).not.toHaveBeenCalled();
});

test('malformed options and unknown providers never start a native request', async () => {
  platform.OS = 'ios';
  await expect(auth.signInWithGoogle(undefined as unknown as GoogleNativeSignInOptions)).rejects.toThrow('A Google web client ID is required.');
  await expect(auth.signInWithApple({ nonce: 42 as unknown as string })).rejects.toThrow('An Apple sign-in nonce is required.');
  expect(auth.isNativeSignInAvailable('other' as 'apple')).toBe(false);
  expect(appRequest).not.toHaveBeenCalled();
});

test('web reports native sign-in unavailable without a browser window', async () => {
  expect(web.isNativeSignInAvailable('google')).toBe(false);
  expect(web.isNativeSignInAvailable('apple')).toBe(false);
  await expect(web.signInWithGoogle({ webClientId: 'web-client' })).rejects.toThrow('unavailable on the web');
  await expect(web.signInWithApple({ nonce: 'fresh-nonce' })).rejects.toThrow('unavailable on the web');
});

test('the OAuth transaction API still delegates request creation and callback validation', async () => {
  const options = { clientId: 'web-client', redirectUri: 'https://example.com/return' };
  const request = {
    provider: 'google' as const,
    redirectUri: options.redirectUri,
    state: 'request-state',
    nonce: 'request-nonce',
    codeVerifier: 'request-verifier',
    authorizationUrl: 'https://example.com/authorize'
  };
  requestAuth.mockResolvedValueOnce(JSON.stringify({ ok: true, value: request }));
  expect(await auth.createRequest('google', options)).toEqual(request);
  expect(requestAuth).toHaveBeenLastCalledWith(JSON.stringify({ action: 'createRequest', provider: 'google', options }));

  const callback = { url: 'https://example.com/return?code=oauth-code&state=request-state' };
  expect(await auth.readCallback(request, callback)).toEqual({ status: 'success', code: 'oauth-code' });
  expect(requestAuth).toHaveBeenLastCalledWith(
    JSON.stringify({
      action: 'readCallback',
      transaction: { provider: 'google', redirectUri: options.redirectUri, state: request.state },
      callback
    })
  );
});
