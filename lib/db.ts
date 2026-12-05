import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { getCloudflareContext } from "@opennextjs/cloudflare";

// در Cloudflare Workers اتصال بین درخواست‌ها قابل استفاده‌ی دوباره نیست؛ هر درخواست کلاینت خودش را دارد
const clients = new WeakMap<object, PrismaClient>();

function client(): PrismaClient {
  const { ctx } = getCloudflareContext();
  let c = clients.get(ctx);
  if (!c) {
    c = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL, max: 3, maxUses: 1 }) });
    clients.set(ctx, c);
  }
  return c;
}

export const db = new Proxy({} as PrismaClient, {
  get(_, prop) {
    const c = client();
    const v = Reflect.get(c, prop, c);
    return typeof v === "function" ? v.bind(c) : v;
  },
});
