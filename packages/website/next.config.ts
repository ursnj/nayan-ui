import path from 'node:path';
import type { NextConfig } from 'next';
import { pageRedirects, pageRewrites } from './src/services/site-routes';

const nextConfig: NextConfig = {
  // No in-memory copy of rendered pages: the server reads its prerendered pages from disk, which
  // the OS caches anyway. Browsing every page took the server to 344 MB with the default 50 MB
  // cache and 231 MB without it, with no slower pages, which matters in a 512 MB container.
  cacheMaxMemorySize: 0,
  experimental: {
    // Load route modules on demand so unused pages and tools do not occupy memory at startup.
    preloadEntriesOnStart: false
  },
  images: {
    localPatterns: [
      { pathname: '/home/engine-shapes.webp', search: '' },
      { pathname: '/games/block-blast.png', search: '' },
      { pathname: '/games/car-racing.png', search: '' },
      { pathname: '/games/treasure-hunt.png', search: '' },
      { pathname: '/logo.webp', search: '' }
    ]
  },
  outputFileTracingRoot: path.resolve(__dirname, '../..'),
  turbopack: {
    root: path.resolve(__dirname, '../..'),
    rules: {
      '**/node_modules/nayan-games/lib/web/*.js': {
        loaders: [{
          loader: path.resolve(__dirname, 'scripts/playtura-sculta-loader.cjs'),
          options: { adapter: path.resolve(__dirname, 'src/components/games/modeling/sculta.ts') }
        }]
      }
    }
  },
  output: 'standalone',
  serverExternalPackages: ['@napi-rs/canvas', 'docx', 'exceljs', 'jszip', 'pdf-lib', 'pdf-lib-encrypt', 'pdfjs-dist', 'pptxgenjs', 'sharp', 'undici'],
  outputFileTracingIncludes: {
    '/api/pdf-tools/**/*': ['../../node_modules/pdfjs-dist/{legacy/build/pdf.worker.mjs,standard_fonts/**/*}']
  },
  skipTrailingSlashRedirect: true,
  async redirects() {
    return [
      ...pageRedirects,
      { source: '/react/chip', destination: '/react/badge', permanent: true },
      ...['/chip', '/components/chip', '/react-native/chip', '/tags/chip', '/tags/react-native-chip'].map((source) => ({
        source,
        destination: '/components/badge',
        permanent: true
      }))
    ];
  },
  async rewrites() {
    return [
      { source: '/game-engine/playground/:path+', destination: '/playground/:path*' },
      ...pageRewrites,
      { source: '/engine-ui/:path*', destination: '/ui/:path*' },
      { source: '/nayan-ui/:path*', destination: '/ui/:path*' },
      { source: '/engine.json', destination: '/nayan-game-engine.json' },
      { source: '/seo/game-engine/playground.png', destination: '/seo/nayan-playground.png' },
      { source: '/seo/artwork/pages/game-engine/playground.jpg', destination: '/seo/artwork/pages/nayan-playground.jpg' },
      { source: '/seo/artwork/games.jpg', destination: '/seo/artwork/nayan-games.jpg' },
      { source: '/seo/:product(game-engine|games|video-editor).png', destination: '/seo/nayan-:product.png' },
      { source: '/seo/nayan-:product(game-engine|games)/:path*', destination: '/seo/:product/:path*' },
      { source: '/seo/artwork/pages/nayan-:product(game-engine|games|video-editor)/:path*', destination: '/seo/artwork/pages/:product/:path*' }
    ];
  }
};

export default nextConfig;
