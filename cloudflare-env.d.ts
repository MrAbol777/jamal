declare global {
  interface CloudflareEnv {
    BROWSER: import("@cloudflare/puppeteer").BrowserWorker;
  }
}

export {};
