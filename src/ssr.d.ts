declare module '@ssr' {
  export function renderApp(request: Request): Promise<string | null>;
}
