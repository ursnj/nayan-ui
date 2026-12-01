import { requestAuth } from './bridge';
import { createGoogleWebSignIn } from './googleWeb';
import { isNativeSignInAvailable, signInWithApple, signInWithGoogle } from './identity';

export type SignInProvider = 'google' | 'apple';

export interface GoogleNativeSignInOptions {
  /** Google Web application OAuth client ID used by the backend to verify the ID token. */
  webClientId: string;
  /** iOS OAuth client ID. Defaults to GIDClientID in Info.plist. Android ignores it. */
  iosClientId?: string;
}

export interface AppleNativeSignInOptions {
  /** Fresh nonce the backend must match against the verified identity token. */
  nonce: string;
}

export type GoogleNativeSignInResult = { status: 'cancelled' } | { status: 'success'; idToken: string };
export type AppleNativeSignInResult = { status: 'cancelled' } | { status: 'success'; identityToken: string; givenName?: string; familyName?: string };

export interface GoogleWebSignInOptions {
  webClientId: string;
  /** Google OAuth scopes. Defaults to profile, openid and email. */
  scopes?: readonly string[];
}

export type GoogleWebSignInResult = { status: 'cancelled' } | { status: 'success'; accessToken: string };

export interface GoogleWebSignIn {
  /** Open the Google popup from a browser user action. */
  signIn(): Promise<GoogleWebSignInResult>;
  /** Release the client and ignore any outstanding popup result. */
  dispose(): void;
}

export interface SignInOptions {
  /** Google web OAuth client ID or Apple Services ID. */
  clientId: string;
  /** Provider-registered HTTPS callback on your backend. */
  redirectUri: string;
}

export interface SignInTransaction {
  provider: SignInProvider;
  redirectUri: string;
  /** Store with the pending session and consume it once on the backend. */
  state: string;
}

export type SignInRequest = SignInTransaction & {
  authorizationUrl: string;
  /** Match against the nonce claim of the verified ID token on your backend. */
  nonce: string;
} & ({ provider: 'google'; codeVerifier: string } | { provider: 'apple'; codeVerifier?: never });

export interface SignInCallback {
  /** HTTPS callback URL, including the query for Google. */
  url: string;
  /** Raw application/x-www-form-urlencoded POST body for Apple. */
  body?: string;
}

export type SignInCallbackResult = { status: 'success'; code: string } | { status: 'cancelled' } | { status: 'denied' };

async function request<T>(command: object): Promise<T> {
  const result = JSON.parse(await requestAuth(JSON.stringify(command))) as { ok: true; value: T } | { ok: false; error: string };
  if (!result.ok) throw new Error(result.error);
  return result.value;
}

export const auth = {
  /** Whether this native build has a bridge for the provider. */
  isNativeSignInAvailable,
  /** Present Google sign-in on Android or iOS and return its ID token. */
  signInWithGoogle,
  /** Present the Apple authorization sheet on iOS and return its identity token. */
  signInWithApple,
  /** Prepare Google's browser popup for token-based sign-in. */
  createGoogleWebSignIn,
  /** Create a fresh transaction before opening the authorization URL in the system browser. */
  createRequest(provider: SignInProvider, options: SignInOptions): Promise<SignInRequest> {
    return request({ action: 'createRequest', provider, options });
  },
  /** Parse the provider callback against the saved transaction. Exchange the code on your backend. */
  readCallback({ provider, redirectUri, state }: SignInTransaction, callback: SignInCallback): Promise<SignInCallbackResult> {
    return request({ action: 'readCallback', transaction: { provider, redirectUri, state }, callback });
  }
};
