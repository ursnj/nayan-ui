import { serveStdio, StdioServerTransport } from '@modelcontextprotocol/server/stdio';
import { createServer } from './server';

export function startMcp() {
  const audit =
    process.env.NAYAN_MCP_LOG === '1' ? (tool: string, outcome: 'ok' | 'not_found') => console.error(JSON.stringify({ tool, outcome })) : undefined;

  return serveStdio(() => createServer(audit), {
    transport: new StdioServerTransport(process.stdin, process.stdout, { maxBufferSize: 64 * 1024 }),
    maxSubscriptions: 8,
    onerror: () => console.error('Nayan UI MCP transport error.')
  });
}
