import { Platform } from 'react-native';
import NativeEngine from '../native/NativeNayanEngine';
import { requestAppService } from '../native/appServices';
import type { AppleNativeSignInOptions, AppleNativeSignInResult, GoogleNativeSignInOptions, GoogleNativeSignInResult, SignInProvider } from './index';

export function isNativeSignInAvailable(provider: SignInProvider): boolean {
  const supported =
    (provider === 'google' && (Platform.OS === 'android' || Platform.OS === 'ios')) || (provider === 'apple' && Platform.OS === 'ios');
  return supported && (NativeEngine?.hasNativeAuth?.(provider) ?? false);
}

async function signIn<T extends GoogleNativeSignInResult | AppleNativeSignInResult>(action: string, options: object): Promise<T> {
  const result = await requestAppService<T | { code: string; message: string }>({ action, options });
  if (result && typeof result === 'object' && 'code' in result) {
    throw Object.assign(new Error(result.message), { code: result.code });
  }
  return result;
}

export async function signInWithGoogle(options: GoogleNativeSignInOptions): Promise<GoogleNativeSignInResult> {
  if (!isNativeSignInAvailable('google')) throw new Error('Google sign-in requires a native app build with the auth feature enabled.');
  if (typeof options?.webClientId !== 'string' || !options.webClientId.trim()) throw new Error('A Google web client ID is required.');
  return signIn('auth.google', options);
}

export async function signInWithApple(options: AppleNativeSignInOptions): Promise<AppleNativeSignInResult> {
  if (!isNativeSignInAvailable('apple')) throw new Error('Apple sign-in requires an iOS app build with the auth feature enabled.');
  if (typeof options?.nonce !== 'string' || !options.nonce.trim()) throw new Error('An Apple sign-in nonce is required.');
  return signIn('auth.apple', options);
}
