import { mutation } from "./_generated/server";
import { v } from "convex/values";
import { internal } from "./_generated/api";

export const ensureUser = mutation({
  args: {},
  returns: v.union(v.id("users"), v.null()),
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) {
      return null;
    }

    let user = await ctx.db
      .query("users")
      .withIndex("by_clerkId", (q) => q.eq("clerkId", identity.subject))
      .unique();

    if (!user) {
      // Create user from identity if webhook hasn't fired yet
      const userId = await ctx.db.insert("users", {
        clerkId: identity.subject,
        name: identity.name ?? "Unknown",
        email: identity.email ?? "",
        imageUrl: identity.pictureUrl ?? undefined,
      });
      user = await ctx.db.get(userId);

      // Seed demo data for new users
      if (user) {
        await ctx.scheduler.runAfter(0, internal.seed.seedDemoData, {
          userId: user._id,
        });
      }
    }

    return user?._id ?? null;
  },
});
