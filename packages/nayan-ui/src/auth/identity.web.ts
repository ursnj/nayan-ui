import type { AppleNativeSignInOptions, AppleNativeSignInResult, GoogleNativeSignInOptions, GoogleNativeSignInResult, SignInProvider } from './index';

export function isNativeSignInAvailable(_provider: SignInProvider): boolean {
  return false;
}

export async function signInWithGoogle(_options: GoogleNativeSignInOptions): Promise<GoogleNativeSignInResult> {
  throw new Error('Native Google sign-in is unavailable on the web.');
}

export async function signInWithApple(_options: AppleNativeSignInOptions): Promise<AppleNativeSignInResult> {
  throw new Error('Native Apple sign-in is unavailable on the web.');
}
