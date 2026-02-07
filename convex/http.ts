import { httpRouter } from "convex/server";
import { httpAction } from "./_generated/server";
import { internal } from "./_generated/api";
import { Webhook } from "svix";

const http = httpRouter();

http.route({
  path: "/clerk-webhook",
  method: "POST",
  handler: httpAction(async (ctx, req) => {
    const webhookSecret = process.env.CLERK_WEBHOOK_SECRET;
    if (!webhookSecret) {
      return new Response("Missing CLERK_WEBHOOK_SECRET", { status: 500 });
    }

    const svixId = req.headers.get("svix-id");
    const svixTimestamp = req.headers.get("svix-timestamp");
    const svixSignature = req.headers.get("svix-signature");

    if (!svixId || !svixTimestamp || !svixSignature) {
      return new Response("Missing svix headers", { status: 400 });
    }

    const body = await req.text();

    const wh = new Webhook(webhookSecret);
    let evt: {
      type: string;
      data: {
        id: string;
        first_name: string | null;
        last_name: string | null;
        email_addresses: Array<{ email_address: string }>;
        image_url: string | null;
      };
    };

    try {
      evt = wh.verify(body, {
        "svix-id": svixId,
        "svix-timestamp": svixTimestamp,
        "svix-signature": svixSignature,
      }) as typeof evt;
    } catch {
      return new Response("Invalid webhook signature", { status: 400 });
    }

    const { type, data } = evt;

    if (type === "user.created" || type === "user.updated") {
      const name =
        [data.first_name, data.last_name].filter(Boolean).join(" ") ||
        "Unknown";
      const email = data.email_addresses[0]?.email_address ?? "";

      await ctx.runMutation(internal.users.upsertUser, {
        clerkId: data.id,
        name,
        email,
        imageUrl: data.image_url ?? undefined,
      });
    }

    return new Response("OK", { status: 200 });
  }),
});

export default http;
