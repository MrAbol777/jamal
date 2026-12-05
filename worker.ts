// ورودی Worker: برنامه‌ی ساخته‌شده توسط OpenNext + کار روزانه‌ی نگه‌دارنده‌ی دیتابیس
import handler from "./.open-next/worker.js";

const worker = {
  fetch: handler.fetch,
  async scheduled(_event: unknown, env: { WORKER_SELF_REFERENCE: { fetch: typeof fetch } }, ctx: { waitUntil(p: Promise<unknown>): void }) {
    ctx.waitUntil(env.WORKER_SELF_REFERENCE.fetch("https://self.local/api/health"));
  },
};

export default worker;
