import type { GoogleWebSignIn, GoogleWebSignInOptions } from './index';

export async function createGoogleWebSignIn(_options: GoogleWebSignInOptions): Promise<GoogleWebSignIn> {
  throw new Error('The Google token popup requires a browser.');
}
