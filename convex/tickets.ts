import { query, mutation } from "./_generated/server";
import { v } from "convex/values";

const ticketReturnValidator = v.object({
  _id: v.id("tickets"),
  _creationTime: v.number(),
  projectId: v.id("projects"),
  workspaceId: v.id("workspaces"),
  title: v.string(),
  description: v.optional(v.string()),
  status: v.union(
    v.literal("backlog"),
    v.literal("todo"),
    v.literal("in_progress"),
    v.literal("in_review"),
    v.literal("done"),
    v.literal("cancelled"),
  ),
  priority: v.union(
    v.literal("none"),
    v.literal("low"),
    v.literal("medium"),
    v.literal("high"),
    v.literal("urgent"),
  ),
  assigneeId: v.optional(v.id("users")),
  reporterId: v.id("users"),
  deadline: v.optional(v.number()),
  ticketNumber: v.number(),
});

const ticketWithCommentCountValidator = v.object({
  _id: v.id("tickets"),
  _creationTime: v.number(),
  projectId: v.id("projects"),
  workspaceId: v.id("workspaces"),
  title: v.string(),
  description: v.optional(v.string()),
  status: v.union(
    v.literal("backlog"),
    v.literal("todo"),
    v.literal("in_progress"),
    v.literal("in_review"),
    v.literal("done"),
    v.literal("cancelled"),
  ),
  priority: v.union(
    v.literal("none"),
    v.literal("low"),
    v.literal("medium"),
    v.literal("high"),
    v.literal("urgent"),
  ),
  assigneeId: v.optional(v.id("users")),
  reporterId: v.id("users"),
  deadline: v.optional(v.number()),
  ticketNumber: v.number(),
  commentCount: v.number(),
});

export const create = mutation({
  args: {
    projectId: v.id("projects"),
    title: v.string(),
    description: v.optional(v.string()),
    status: v.union(
      v.literal("backlog"),
      v.literal("todo"),
      v.literal("in_progress"),
      v.literal("in_review"),
      v.literal("done"),
      v.literal("cancelled"),
    ),
    priority: v.union(
      v.literal("none"),
      v.literal("low"),
      v.literal("medium"),
      v.literal("high"),
      v.literal("urgent"),
    ),
    assigneeId: v.optional(v.id("users")),
    deadline: v.optional(v.number()),
  },
  returns: v.id("tickets"),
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

    const project = await ctx.db.get(args.projectId);
    if (!project) {
      throw new Error("Project not found");
    }

    // Get next ticket number for this project
    const existingTickets = await ctx.db
      .query("tickets")
      .withIndex("by_projectId", (q) => q.eq("projectId", args.projectId))
      .collect();
    const ticketNumber = existingTickets.length + 1;

    return await ctx.db.insert("tickets", {
      projectId: args.projectId,
      workspaceId: project.workspaceId,
      title: args.title,
      description: args.description,
      status: args.status,
      priority: args.priority,
      assigneeId: args.assigneeId,
      reporterId: user._id,
      deadline: args.deadline,
      ticketNumber,
    });
  },
});

export const list = query({
  args: {
    projectId: v.id("projects"),
    status: v.optional(
      v.union(
        v.literal("backlog"),
        v.literal("todo"),
        v.literal("in_progress"),
        v.literal("in_review"),
        v.literal("done"),
        v.literal("cancelled"),
      ),
    ),
  },
  returns: v.array(ticketReturnValidator),
  handler: async (ctx, args) => {
    if (args.status) {
      return await ctx.db
        .query("tickets")
        .withIndex("by_projectId_and_status", (q) =>
          q.eq("projectId", args.projectId).eq("status", args.status!),
        )
        .collect();
    }
    return await ctx.db
      .query("tickets")
      .withIndex("by_projectId", (q) => q.eq("projectId", args.projectId))
      .collect();
  },
});

export const listWithCommentCounts = query({
  args: { projectId: v.id("projects") },
  returns: v.array(ticketWithCommentCountValidator),
  handler: async (ctx, args) => {
    const tickets = await ctx.db
      .query("tickets")
      .withIndex("by_projectId", (q) => q.eq("projectId", args.projectId))
      .collect();

    return await Promise.all(
      tickets.map(async (ticket) => {
        const comments = await ctx.db
          .query("comments")
          .withIndex("by_ticketId", (q) => q.eq("ticketId", ticket._id))
          .collect();

        return {
          ...ticket,
          commentCount: comments.filter((comment) => !comment.parentId).length,
        };
      }),
    );
  },
});

export const get = query({
  args: { ticketId: v.id("tickets") },
  returns: v.union(
    v.object({
      _id: v.id("tickets"),
      _creationTime: v.number(),
      projectId: v.id("projects"),
      workspaceId: v.id("workspaces"),
      title: v.string(),
      description: v.optional(v.string()),
      status: v.union(
        v.literal("backlog"),
        v.literal("todo"),
        v.literal("in_progress"),
        v.literal("in_review"),
        v.literal("done"),
        v.literal("cancelled"),
      ),
      priority: v.union(
        v.literal("none"),
        v.literal("low"),
        v.literal("medium"),
        v.literal("high"),
        v.literal("urgent"),
      ),
      assigneeId: v.optional(v.id("users")),
      reporterId: v.id("users"),
      deadline: v.optional(v.number()),
      ticketNumber: v.number(),
      assignee: v.union(
        v.object({
          _id: v.id("users"),
          name: v.string(),
          imageUrl: v.optional(v.string()),
        }),
        v.null(),
      ),
      reporter: v.union(
        v.object({
          _id: v.id("users"),
          name: v.string(),
          imageUrl: v.optional(v.string()),
        }),
        v.null(),
      ),
    }),
    v.null(),
  ),
  handler: async (ctx, args) => {
    const ticket = await ctx.db.get(args.ticketId);
    if (!ticket) return null;

    const reporter = await ctx.db.get(ticket.reporterId);
    const assignee = ticket.assigneeId
      ? await ctx.db.get(ticket.assigneeId)
      : null;

    return {
      ...ticket,
      reporter: reporter
        ? { _id: reporter._id, name: reporter.name, imageUrl: reporter.imageUrl }
        : null,
      assignee: assignee
        ? { _id: assignee._id, name: assignee.name, imageUrl: assignee.imageUrl }
        : null,
    };
  },
});

export const update = mutation({
  args: {
    ticketId: v.id("tickets"),
    title: v.optional(v.string()),
    description: v.optional(v.string()),
    status: v.optional(
      v.union(
        v.literal("backlog"),
        v.literal("todo"),
        v.literal("in_progress"),
        v.literal("in_review"),
        v.literal("done"),
        v.literal("cancelled"),
      ),
    ),
    priority: v.optional(
      v.union(
        v.literal("none"),
        v.literal("low"),
        v.literal("medium"),
        v.literal("high"),
        v.literal("urgent"),
      ),
    ),
    assigneeId: v.optional(v.id("users")),
    deadline: v.optional(v.number()),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) {
      throw new Error("Not authenticated");
    }

    const ticket = await ctx.db.get(args.ticketId);
    if (!ticket) {
      throw new Error("Ticket not found");
    }

    const { ticketId, ...updates } = args;
    const cleanUpdates: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(updates)) {
      if (value !== undefined) {
        cleanUpdates[key] = value;
      }
    }

    await ctx.db.patch(ticketId, cleanUpdates);
    return null;
  },
});

export const remove = mutation({
  args: { ticketId: v.id("tickets") },
  returns: v.null(),
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) {
      throw new Error("Not authenticated");
    }

    const ticket = await ctx.db.get(args.ticketId);
    if (!ticket) {
      throw new Error("Ticket not found");
    }

    // Delete comments
    const comments = await ctx.db
      .query("comments")
      .withIndex("by_ticketId", (q) => q.eq("ticketId", args.ticketId))
      .collect();
    for (const comment of comments) {
      await ctx.db.delete(comment._id);
    }

    // Delete attachments
    const attachments = await ctx.db
      .query("attachments")
      .withIndex("by_ticketId", (q) => q.eq("ticketId", args.ticketId))
      .collect();
    for (const attachment of attachments) {
      await ctx.storage.delete(attachment.storageId);
      await ctx.db.delete(attachment._id);
    }

    await ctx.db.delete(args.ticketId);
    return null;
  },
});

export const listByWorkspace = query({
  args: { workspaceId: v.id("workspaces") },
  returns: v.array(ticketReturnValidator),
  handler: async (ctx, args) => {
    return await ctx.db
      .query("tickets")
      .withIndex("by_workspaceId", (q) =>
        q.eq("workspaceId", args.workspaceId),
      )
      .collect();
  },
});

export const listByAssignee = query({
  args: { workspaceId: v.id("workspaces") },
  returns: v.array(ticketReturnValidator),
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return [];
    const user = await ctx.db
      .query("users")
      .withIndex("by_clerkId", (q) => q.eq("clerkId", identity.subject))
      .unique();
    if (!user) return [];

    const tickets = await ctx.db
      .query("tickets")
      .withIndex("by_assigneeId", (q) => q.eq("assigneeId", user._id))
      .collect();

    return tickets.filter((t) => t.workspaceId === args.workspaceId);
  },
});
