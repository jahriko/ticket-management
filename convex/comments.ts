import { query, mutation } from "./_generated/server";
import { v } from "convex/values";

const commentWithAuthorValidator = v.object({
  _id: v.id("comments"),
  _creationTime: v.number(),
  ticketId: v.id("tickets"),
  authorId: v.id("users"),
  content: v.string(),
  parentId: v.optional(v.id("comments")),
  author: v.object({
    _id: v.id("users"),
    name: v.string(),
    imageUrl: v.optional(v.string()),
  }),
  replyCount: v.number(),
});

export const list = query({
  args: { ticketId: v.id("tickets") },
  returns: v.array(commentWithAuthorValidator),
  handler: async (ctx, args) => {
    const comments = await ctx.db
      .query("comments")
      .withIndex("by_ticketId", (q) => q.eq("ticketId", args.ticketId))
      .collect();

    // Only top-level comments (no parentId)
    const topLevel = comments.filter((c) => !c.parentId);

    const result = await Promise.all(
      topLevel.map(async (comment) => {
        const author = await ctx.db.get(comment.authorId);
        const replies = comments.filter(
          (c) => c.parentId === comment._id,
        );
        return {
          ...comment,
          author: author
            ? {
                _id: author._id,
                name: author.name,
                imageUrl: author.imageUrl,
              }
            : { _id: comment.authorId, name: "Unknown", imageUrl: undefined },
          replyCount: replies.length,
        };
      }),
    );

    return result;
  },
});

export const listReplies = query({
  args: { parentId: v.id("comments") },
  returns: v.array(commentWithAuthorValidator),
  handler: async (ctx, args) => {
    const replies = await ctx.db
      .query("comments")
      .withIndex("by_parentId", (q) => q.eq("parentId", args.parentId))
      .collect();

    const result = await Promise.all(
      replies.map(async (reply) => {
        const author = await ctx.db.get(reply.authorId);
        // Count nested replies
        const nestedReplies = await ctx.db
          .query("comments")
          .withIndex("by_parentId", (q) => q.eq("parentId", reply._id))
          .collect();
        return {
          ...reply,
          author: author
            ? {
                _id: author._id,
                name: author.name,
                imageUrl: author.imageUrl,
              }
            : { _id: reply.authorId, name: "Unknown", imageUrl: undefined },
          replyCount: nestedReplies.length,
        };
      }),
    );

    return result;
  },
});

export const create = mutation({
  args: {
    ticketId: v.id("tickets"),
    content: v.string(),
    parentId: v.optional(v.id("comments")),
  },
  returns: v.id("comments"),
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

    return await ctx.db.insert("comments", {
      ticketId: args.ticketId,
      authorId: user._id,
      content: args.content,
      parentId: args.parentId,
    });
  },
});

export const update = mutation({
  args: {
    commentId: v.id("comments"),
    content: v.string(),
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

    const comment = await ctx.db.get(args.commentId);
    if (!comment) {
      throw new Error("Comment not found");
    }
    if (comment.authorId !== user._id) {
      throw new Error("Not authorized to edit this comment");
    }

    await ctx.db.patch(args.commentId, { content: args.content });
    return null;
  },
});

export const remove = mutation({
  args: { commentId: v.id("comments") },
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

    const comment = await ctx.db.get(args.commentId);
    if (!comment) {
      throw new Error("Comment not found");
    }
    if (comment.authorId !== user._id) {
      throw new Error("Not authorized to delete this comment");
    }

    // Delete replies
    const replies = await ctx.db
      .query("comments")
      .withIndex("by_parentId", (q) => q.eq("parentId", args.commentId))
      .collect();
    for (const reply of replies) {
      await ctx.db.delete(reply._id);
    }

    await ctx.db.delete(args.commentId);
    return null;
  },
});
