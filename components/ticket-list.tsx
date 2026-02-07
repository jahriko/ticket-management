"use client";

import { Doc, Id } from "@/convex/_generated/dataModel";
import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  statusColor,
  statusLabel,
  priorityColor,
  priorityLabel,
  type TicketStatus,
  type TicketPriority,
} from "@/lib/ticket-utils";
import { cn } from "@/lib/utils";
import { format } from "date-fns";

type TicketListProps = {
  tickets: Array<Doc<"tickets">>;
  workspaceId: Id<"workspaces">;
  onTicketClick: (ticketId: Id<"tickets">) => void;
};

export const TicketList = ({
  tickets,
  workspaceId,
  onTicketClick,
}: TicketListProps) => {
  const members = useQuery(api.workspaces.getMembers, { workspaceId });
  const memberMap = new Map(
    members?.map((m) => [
      m.userId,
      { name: m.name, imageUrl: m.imageUrl },
    ]) ?? [],
  );

  if (tickets.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
        <p>No tickets found.</p>
      </div>
    );
  }

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead className="w-16">#</TableHead>
          <TableHead>Title</TableHead>
          <TableHead className="w-28">Status</TableHead>
          <TableHead className="w-24">Priority</TableHead>
          <TableHead className="w-36">Assignee</TableHead>
          <TableHead className="w-28">Deadline</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {tickets.map((ticket) => {
          const assignee = ticket.assigneeId
            ? memberMap.get(ticket.assigneeId)
            : null;
          return (
            <TableRow
              key={ticket._id}
              className="cursor-pointer"
              onClick={() => onTicketClick(ticket._id)}
            >
              <TableCell className="text-muted-foreground">
                {ticket.ticketNumber}
              </TableCell>
              <TableCell className="font-medium">{ticket.title}</TableCell>
              <TableCell>
                <Badge
                  variant="secondary"
                  className={cn(
                    "rounded-full px-2.5 py-0.5 text-[11px] font-semibold",
                    statusColor[ticket.status as TicketStatus],
                  )}
                >
                  {statusLabel(ticket.status as TicketStatus)}
                </Badge>
              </TableCell>
              <TableCell>
                <Badge
                  variant="secondary"
                  className={cn(
                    "rounded-full px-2.5 py-0.5 text-[11px] font-semibold",
                    priorityColor[ticket.priority as TicketPriority],
                  )}
                >
                  {priorityLabel(ticket.priority as TicketPriority)}
                </Badge>
              </TableCell>
              <TableCell>
                {assignee ? (
                  <div className="flex items-center gap-2">
                    <Avatar className="h-5 w-5">
                      <AvatarImage src={assignee.imageUrl} />
                      <AvatarFallback className="text-[9px]">
                        {assignee.name
                          .split(" ")
                          .map((n) => n[0])
                          .join("")
                          .toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                    <span className="text-sm">{assignee.name}</span>
                  </div>
                ) : (
                  <span className="text-sm text-muted-foreground">--</span>
                )}
              </TableCell>
              <TableCell className="text-sm">
                {ticket.deadline
                  ? format(new Date(ticket.deadline), "MMM d, yyyy")
                  : "--"}
              </TableCell>
            </TableRow>
          );
        })}
      </TableBody>
    </Table>
  );
};
