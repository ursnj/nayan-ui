declare module 'nayan-mcp:embedded' {
  type SourceFile = { path: string; text: string };
  export const sources: Record<string, { default: SourceFile } & Partial<Record<'web' | 'native' | 'ios' | 'android', SourceFile>>>;
  export const theme: { path: string; palettes: Record<'light' | 'dark', Record<string, string>> };
  export const compressedApi: string;
}
