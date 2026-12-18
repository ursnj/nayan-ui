/** Start the read-only documentation MCP endpoint on this process's stdin and stdout. */
export function startMcp(): { close(): Promise<void> };
