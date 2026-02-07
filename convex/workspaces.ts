import { query, mutation } from "./_generated/server";
import { v } from "convex/values";

export const create = mutation({
  args: {
    name: v.string(),
    slug: v.string(),
    description: v.optional(v.string()),
  },
  returns: v.id("workspaces"),
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) {
      throw new Error("Not authenticated");
    }
    const user = await ctx.db
      .query("users")
      .withIndex("by_clerkId", (q) => q.eq("clerkId", identity.subject))
      .unique();
    if (!user) {
      throw new Error("User not found");
    }

    const existingSlug = await ctx.db
      .query("workspaces")
      .withIndex("by_slug", (q) => q.eq("slug", args.slug))
      .unique();
    if (existingSlug) {
      throw new Error("Workspace slug already taken");
    }

    const workspaceId = await ctx.db.insert("workspaces", {
      name: args.name,
      slug: args.slug,
      description: args.description,
      ownerId: user._id,
    });

    await ctx.db.insert("workspaceMembers", {
      workspaceId,
      userId: user._id,
      role: "owner" as const,
    });

    return workspaceId;
  },
});

export const list = query({
  args: {},
  returns: v.array(
    v.object({
      _id: v.id("workspaces"),
      _creationTime: v.number(),
      name: v.string(),
      slug: v.string(),
      description: v.optional(v.string()),
      ownerId: v.id("users"),
    }),
  ),
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) {
      return [];
    }
    const user = await ctx.db
      .query("users")
      .withIndex("by_clerkId", (q) => q.eq("clerkId", identity.subject))
      .unique();
    if (!user) {
      return [];
    }

    const memberships = await ctx.db
      .query("workspaceMembers")
      .withIndex("by_userId", (q) => q.eq("userId", user._id))
      .collect();

    const workspaces = await Promise.all(
      memberships.map((m) => ctx.db.get(m.workspaceId)),
    );

    return workspaces.filter(
      (w): w is NonNullable<typeof w> => w !== null,
    );
  },
});

export const get = query({
  args: { workspaceId: v.id("workspaces") },
  returns: v.union(
    v.object({
      _id: v.id("workspaces"),
      _creationTime: v.number(),
      name: v.string(),
      slug: v.string(),
      description: v.optional(v.string()),
      ownerId: v.id("users"),
    }),
    v.null(),
  ),
  handler: async (ctx, args) => {
    return await ctx.db.get(args.workspaceId);
  },
});

export const update = mutation({
  args: {
    workspaceId: v.id("workspaces"),
    name: v.optional(v.string()),
    description: v.optional(v.string()),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) {
      throw new Error("Not authenticated");
    }
    const user = await ctx.db
      .query("users")
      .withIndex("by_clerkId", (q) => q.eq("clerkId", identity.subject))
      .unique();
    if (!user) {
      throw new Error("User not found");
    }

    const member = await ctx.db
      .query("workspaceMembers")
      .withIndex("by_workspaceId_and_userId", (q) =>
        q.eq("workspaceId", args.workspaceId).eq("userId", user._id),
      )
      .unique();
    if (!member || member.role === "member") {
      throw new Error("Not authorized");
    }

    const updates: Record<string, string> = {};
    if (args.name !== undefined) updates.name = args.name;
    if (args.description !== undefined) updates.description = args.description;

    await ctx.db.patch(args.workspaceId, updates);
    return null;
  },
});

export const getMembers = query({
  args: { workspaceId: v.id("workspaces") },
  returns: v.array(
    v.object({
      memberId: v.id("workspaceMembers"),
      userId: v.id("users"),
      role: v.union(
        v.literal("owner"),
        v.literal("admin"),
        v.literal("member"),
      ),
      name: v.string(),
      email: v.string(),
      imageUrl: v.optional(v.string()),
    }),
  ),
  handler: async (ctx, args) => {
    const members = await ctx.db
      .query("workspaceMembers")
      .withIndex("by_workspaceId", (q) =>
        q.eq("workspaceId", args.workspaceId),
      )
      .collect();

    const result = await Promise.all(
      members.map(async (m) => {
        const user = await ctx.db.get(m.userId);
        if (!user) return null;
        return {
          memberId: m._id,
          userId: m.userId,
          role: m.role,
          name: user.name,
          email: user.email,
          imageUrl: user.imageUrl,
        };
      }),
    );

    return result.filter(
      (r): r is NonNullable<typeof r> => r !== null,
    );
  },
});

export const addMember = mutation({
  args: {
    workspaceId: v.id("workspaces"),
    email: v.string(),
    role: v.union(v.literal("admin"), v.literal("member")),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) {
      throw new Error("Not authenticated");
    }
    const currentUser = await ctx.db
      .query("users")
      .withIndex("by_clerkId", (q) => q.eq("clerkId", identity.subject))
      .unique();
    if (!currentUser) {
      throw new Error("User not found");
    }

    const currentMember = await ctx.db
      .query("workspaceMembers")
      .withIndex("by_workspaceId_and_userId", (q) =>
        q.eq("workspaceId", args.workspaceId).eq("userId", currentUser._id),
      )
      .unique();
    if (!currentMember || currentMember.role === "member") {
      throw new Error("Not authorized");
    }

    const users = await ctx.db.query("users").collect();
    const targetUser = users.find((u) => u.email === args.email);
    if (!targetUser) {
      throw new Error("User not found with that email");
    }

    const existingMember = await ctx.db
      .query("workspaceMembers")
      .withIndex("by_workspaceId_and_userId", (q) =>
        q.eq("workspaceId", args.workspaceId).eq("userId", targetUser._id),
      )
      .unique();
    if (existingMember) {
      throw new Error("User is already a member");
    }

    await ctx.db.insert("workspaceMembers", {
      workspaceId: args.workspaceId,
      userId: targetUser._id,
      role: args.role,
    });

    return null;
  },
});

export const removeMember = mutation({
  args: {
    memberId: v.id("workspaceMembers"),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) {
      throw new Error("Not authenticated");
    }
    const currentUser = await ctx.db
      .query("users")
      .withIndex("by_clerkId", (q) => q.eq("clerkId", identity.subject))
      .unique();
    if (!currentUser) {
      throw new Error("User not found");
    }

    const memberToRemove = await ctx.db.get(args.memberId);
    if (!memberToRemove) {
      throw new Error("Member not found");
    }

    if (memberToRemove.role === "owner") {
      throw new Error("Cannot remove the owner");
    }

    const currentMember = await ctx.db
      .query("workspaceMembers")
      .withIndex("by_workspaceId_and_userId", (q) =>
        q
          .eq("workspaceId", memberToRemove.workspaceId)
          .eq("userId", currentUser._id),
      )
      .unique();
    if (!currentMember || currentMember.role === "member") {
      throw new Error("Not authorized");
    }

    await ctx.db.delete(args.memberId);
    return null;
  },
});

export const updateMemberRole = mutation({
  args: {
    memberId: v.id("workspaceMembers"),
    role: v.union(v.literal("admin"), v.literal("member")),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) {
      throw new Error("Not authenticated");
    }
    const currentUser = await ctx.db
      .query("users")
      .withIndex("by_clerkId", (q) => q.eq("clerkId", identity.subject))
      .unique();
    if (!currentUser) {
      throw new Error("User not found");
    }

    const memberToUpdate = await ctx.db.get(args.memberId);
    if (!memberToUpdate) {
      throw new Error("Member not found");
    }

    if (memberToUpdate.role === "owner") {
      throw new Error("Cannot change the owner's role");
    }

    const currentMember = await ctx.db
      .query("workspaceMembers")
      .withIndex("by_workspaceId_and_userId", (q) =>
        q
          .eq("workspaceId", memberToUpdate.workspaceId)
          .eq("userId", currentUser._id),
      )
      .unique();
    if (!currentMember || currentMember.role !== "owner") {
      throw new Error("Only the owner can change roles");
    }

    await ctx.db.patch(args.memberId, { role: args.role });
    return null;
  },
});
