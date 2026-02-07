import { internalMutation } from "./_generated/server";
import { v } from "convex/values";

export const seedDemoData = internalMutation({
  args: { userId: v.id("users") },
  returns: v.null(),
  handler: async (ctx, args) => {
    // Check if user already has workspaces
    const existingMemberships = await ctx.db
      .query("workspaceMembers")
      .withIndex("by_userId", (q) => q.eq("userId", args.userId))
      .collect();

    if (existingMemberships.length > 0) {
      return null;
    }

    // Create demo workspace
    const workspaceId = await ctx.db.insert("workspaces", {
      name: "Demo Workspace",
      slug: "demo-workspace",
      description:
        "A sample workspace to explore the issue tracker features.",
      ownerId: args.userId,
    });

    await ctx.db.insert("workspaceMembers", {
      workspaceId,
      userId: args.userId,
      role: "owner" as const,
    });

    // Create projects
    const frontendProjectId = await ctx.db.insert("projects", {
      workspaceId,
      name: "Frontend App",
      description: "The main web application built with Next.js and React.",
      icon: "🖥️",
    });

    const backendProjectId = await ctx.db.insert("projects", {
      workspaceId,
      name: "API Backend",
      description: "REST and real-time API services.",
      icon: "⚙️",
    });

    const designProjectId = await ctx.db.insert("projects", {
      workspaceId,
      name: "Design System",
      description: "Shared component library and design tokens.",
      icon: "🎨",
    });

    // Seed tickets for Frontend App
    const ticket1 = await ctx.db.insert("tickets", {
      projectId: frontendProjectId,
      workspaceId,
      title: "Implement user dashboard",
      description:
        "Build the main dashboard view showing recent activity, assigned tickets, and project overview cards.",
      status: "in_progress" as const,
      priority: "high" as const,
      assigneeId: args.userId,
      reporterId: args.userId,
      deadline: Date.now() + 7 * 24 * 60 * 60 * 1000,
      ticketNumber: 1,
    });

    await ctx.db.insert("tickets", {
      projectId: frontendProjectId,
      workspaceId,
      title: "Add dark mode support",
      description: "Implement theme switching with next-themes and persist user preference.",
      status: "todo" as const,
      priority: "medium" as const,
      assigneeId: args.userId,
      reporterId: args.userId,
      ticketNumber: 2,
    });

    await ctx.db.insert("tickets", {
      projectId: frontendProjectId,
      workspaceId,
      title: "Fix mobile navigation overflow",
      description: "The sidebar overflows on smaller viewports causing horizontal scrolling.",
      status: "backlog" as const,
      priority: "low" as const,
      reporterId: args.userId,
      ticketNumber: 3,
    });

    await ctx.db.insert("tickets", {
      projectId: frontendProjectId,
      workspaceId,
      title: "Optimize bundle size",
      description: "Analyze and reduce the JavaScript bundle. Consider code splitting for heavy routes.",
      status: "backlog" as const,
      priority: "none" as const,
      reporterId: args.userId,
      ticketNumber: 4,
    });

    await ctx.db.insert("tickets", {
      projectId: frontendProjectId,
      workspaceId,
      title: "Add keyboard shortcuts",
      description: "Implement keyboard shortcuts for common actions: create ticket (C), search (/).",
      status: "todo" as const,
      priority: "low" as const,
      reporterId: args.userId,
      ticketNumber: 5,
    });

    // Seed tickets for API Backend
    await ctx.db.insert("tickets", {
      projectId: backendProjectId,
      workspaceId,
      title: "Set up rate limiting",
      description: "Implement rate limiting on public API endpoints to prevent abuse.",
      status: "todo" as const,
      priority: "high" as const,
      assigneeId: args.userId,
      reporterId: args.userId,
      deadline: Date.now() + 5 * 24 * 60 * 60 * 1000,
      ticketNumber: 1,
    });

    await ctx.db.insert("tickets", {
      projectId: backendProjectId,
      workspaceId,
      title: "Add webhook retry logic",
      description:
        "Implement exponential backoff retry for failed webhook deliveries.",
      status: "in_review" as const,
      priority: "medium" as const,
      reporterId: args.userId,
      ticketNumber: 2,
    });

    await ctx.db.insert("tickets", {
      projectId: backendProjectId,
      workspaceId,
      title: "Database migration script",
      description: "Write migration scripts for the new schema changes.",
      status: "done" as const,
      priority: "urgent" as const,
      assigneeId: args.userId,
      reporterId: args.userId,
      ticketNumber: 3,
    });

    // Seed tickets for Design System
    await ctx.db.insert("tickets", {
      projectId: designProjectId,
      workspaceId,
      title: "Create button variants",
      description: "Add destructive, outline, ghost, and link button variants.",
      status: "done" as const,
      priority: "medium" as const,
      assigneeId: args.userId,
      reporterId: args.userId,
      ticketNumber: 1,
    });

    await ctx.db.insert("tickets", {
      projectId: designProjectId,
      workspaceId,
      title: "Build modal component",
      description: "Create a reusable modal/dialog component with animation support.",
      status: "in_progress" as const,
      priority: "high" as const,
      reporterId: args.userId,
      ticketNumber: 2,
    });

    // Seed comments on ticket1
    const comment1 = await ctx.db.insert("comments", {
      ticketId: ticket1,
      authorId: args.userId,
      content:
        "Started working on the layout. Using a grid-based approach for the card sections.",
    });

    await ctx.db.insert("comments", {
      ticketId: ticket1,
      authorId: args.userId,
      content:
        "Sounds good. Make sure to handle the loading states with skeletons for a better UX.",
      parentId: comment1,
    });

    await ctx.db.insert("comments", {
      ticketId: ticket1,
      authorId: args.userId,
      content:
        "The activity feed section is trickier than expected. Might need a separate query for it.",
    });

    return null;
  },
});
