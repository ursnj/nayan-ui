import { lookup } from 'node:dns/promises';
import { BlockList, isIP } from 'node:net';
import { Agent, fetch, type RequestInit } from 'undici';

export class BlockedUrlError extends Error {}

const nonPublicIPv4 = new BlockList();
nonPublicIPv4.addSubnet('0.0.0.0', 8);
nonPublicIPv4.addSubnet('10.0.0.0', 8);
nonPublicIPv4.addSubnet('100.64.0.0', 10);
nonPublicIPv4.addSubnet('127.0.0.0', 8);
nonPublicIPv4.addSubnet('169.254.0.0', 16);
nonPublicIPv4.addSubnet('172.16.0.0', 12);
nonPublicIPv4.addSubnet('192.0.0.0', 24);
nonPublicIPv4.addSubnet('192.0.2.0', 24);
nonPublicIPv4.addSubnet('192.168.0.0', 16);
nonPublicIPv4.addSubnet('198.18.0.0', 15);
nonPublicIPv4.addSubnet('198.51.100.0', 24);
nonPublicIPv4.addSubnet('203.0.113.0', 24);
nonPublicIPv4.addSubnet('224.0.0.0', 3);

const globalIPv6 = new BlockList();
globalIPv6.addSubnet('2000::', 3, 'ipv6');
const nonPublicIPv6 = new BlockList();
nonPublicIPv6.addSubnet('2001::', 23, 'ipv6');
nonPublicIPv6.addSubnet('2001:db8::', 32, 'ipv6');
nonPublicIPv6.addSubnet('2002::', 16, 'ipv6');
nonPublicIPv6.addSubnet('3fff::', 20, 'ipv6');

function isPublicAddress(address: string, family: number): boolean {
  if (family === 4) return !nonPublicIPv4.check(address, 'ipv4');
  return family === 6 && globalIPv6.check(address, 'ipv6') && !nonPublicIPv6.check(address, 'ipv6');
}

async function resolvePublicHttpUrl(rawUrl: string) {
  let url: URL;
  try {
    url = new URL(rawUrl);
  } catch {
    throw new BlockedUrlError('Invalid URL');
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    throw new BlockedUrlError('Only http:// and https:// URLs are allowed');
  }
  if (url.username || url.password) throw new BlockedUrlError('URLs with credentials are not allowed');

  const hostname = url.hostname.replace(/^\[|\]$/g, '');
  const literalFamily = isIP(hostname);
  let records;
  try {
    records = literalFamily ? [{ address: hostname, family: literalFamily }] : await lookup(hostname, { all: true });
  } catch {
    throw new BlockedUrlError('Could not resolve host');
  }
  if (!records.length || records.some(({ address, family }) => !isPublicAddress(address, family))) {
    throw new BlockedUrlError('Requests to private/internal addresses are not allowed');
  }
  return { url, records };
}

export async function assertPublicHttpUrl(rawUrl: string): Promise<URL> {
  return (await resolvePublicHttpUrl(rawUrl)).url;
}

/** Pin each connection to validated DNS records, including on every redirect. */
export async function safeFetch(rawUrl: string, init: RequestInit = {}, maxRedirects = 5) {
  let currentUrl = rawUrl;
  for (let hop = 0; hop <= maxRedirects; hop++) {
    const { url, records } = await resolvePublicHttpUrl(currentUrl);
    const dispatcher = new Agent({
      connect: {
        lookup(_hostname, options, callback) {
          if (options.all) {
            callback(null, records);
          } else {
            callback(null, records[0].address, records[0].family);
          }
        }
      }
    });
    try {
      const response = await fetch(url, { ...init, dispatcher, redirect: 'manual' });
      const location = response.headers.get('location');
      if (![301, 302, 303, 307, 308].includes(response.status) || !location) return response;
      await response.body?.cancel();
      currentUrl = new URL(location, url).href;
    } finally {
      // Closing gracefully allows the caller to read a returned response body.
      void dispatcher.close().catch(() => {});
    }
  }
  throw new BlockedUrlError('Too many redirects');
}
