"use client";

import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { Id } from "@/convex/_generated/dataModel";
import { useParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import { Plus, LayoutGrid, List } from "lucide-react";
import { TicketBoard } from "@/components/ticket-board";
import { TicketList } from "@/components/ticket-list";
import { TicketDetailPanel } from "@/components/ticket-detail-panel";
import { CreateTicketDialog } from "@/components/create-ticket-dialog";
import { type TicketStatus } from "@/lib/ticket-utils";
import { useState } from "react";

export default function ProjectPage() {
  const params = useParams();
  const workspaceId = params.workspaceId as Id<"workspaces">;
  const projectId = params.projectId as Id<"projects">;

  const project = useQuery(api.projects.get, { projectId });
  const tickets = useQuery(api.tickets.listWithCommentCounts, { projectId });

  const [createOpen, setCreateOpen] = useState(false);
  const [defaultStatus, setDefaultStatus] = useState<TicketStatus>("todo");
  const [selectedTicketId, setSelectedTicketId] =
    useState<Id<"tickets"> | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);

  const handleTicketClick = (ticketId: Id<"tickets">) => {
    setSelectedTicketId(ticketId);
    setDetailOpen(true);
  };

  const handleCreateWithStatus = (status: TicketStatus) => {
    setDefaultStatus(status);
    setCreateOpen(true);
  };

  if (project === undefined) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-96 w-full" />
      </div>
    );
  }

  if (!project) {
    return <p className="text-muted-foreground">Project not found.</p>;
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">
            {project.icon ? `${project.icon} ` : ""}
            {project.name}
          </h1>
          {project.description && (
            <p className="text-sm text-muted-foreground">
              {project.description}
            </p>
          )}
        </div>
        <Button onClick={() => setCreateOpen(true)}>
          <Plus className="mr-2 h-4 w-4" />
          New Ticket
        </Button>
      </div>

      <Tabs defaultValue="board">
        <TabsList>
          <TabsTrigger value="board" className="gap-1.5">
            <LayoutGrid className="h-3.5 w-3.5" />
            Board
          </TabsTrigger>
          <TabsTrigger value="list" className="gap-1.5">
            <List className="h-3.5 w-3.5" />
            List
          </TabsTrigger>
        </TabsList>
        <TabsContent value="board" className="mt-4">
          {tickets ? (
            <TicketBoard
              tickets={tickets}
              workspaceId={workspaceId}
              onTicketClick={handleTicketClick}
              onCreateTicket={handleCreateWithStatus}
            />
          ) : (
            <Skeleton className="h-96 w-full" />
          )}
        </TabsContent>
        <TabsContent value="list" className="mt-4">
          {tickets ? (
            <TicketList
              tickets={tickets}
              workspaceId={workspaceId}
              onTicketClick={handleTicketClick}
            />
          ) : (
            <Skeleton className="h-96 w-full" />
          )}
        </TabsContent>
      </Tabs>

      <CreateTicketDialog
        projectId={projectId}
        workspaceId={workspaceId}
        open={createOpen}
        onOpenChange={setCreateOpen}
        defaultStatus={defaultStatus}
      />

      <TicketDetailPanel
        ticketId={selectedTicketId}
        workspaceId={workspaceId}
        open={detailOpen}
        onOpenChange={setDetailOpen}
      />
    </div>
  );
}
