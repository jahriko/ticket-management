"use client";

import { Doc } from "@/convex/_generated/dataModel";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  priorityColor,
  priorityLabel,
  type TicketPriority,
} from "@/lib/ticket-utils";
import { cn } from "@/lib/utils";
import { format } from "date-fns";
import { Calendar, MessageSquare } from "lucide-react";

type TicketCardProps = {
  ticket: Doc<"tickets"> & { commentCount?: number };
  assignee?: { name: string; imageUrl?: string } | null;
  onClick?: () => void;
  isDragging?: boolean;
};

export const TicketCard = ({
  ticket,
  assignee,
  onClick,
  isDragging = false,
}: TicketCardProps) => {
  const isOverdue =
    ticket.deadline && ticket.deadline < Date.now() && ticket.status !== "done";

  return (
    <div
      className={cn(
        "cursor-pointer rounded-lg border bg-card p-3 shadow-sm",
        isDragging ? "shadow-md" : "transition-shadow hover:shadow-md",
      )}
      onClick={onClick}
    >
      <div className="mb-2 flex items-start justify-between gap-2">
        <span className="text-xs text-muted-foreground">
          #{ticket.ticketNumber}
        </span>
        <Badge
          variant="secondary"
          className={cn(
            "rounded-full px-2.5 py-0.5 text-[10px] font-semibold tracking-wide",
            priorityColor[ticket.priority as TicketPriority],
          )}
        >
          {priorityLabel(ticket.priority as TicketPriority)}
        </Badge>
      </div>
      <p className="text-sm font-medium leading-snug line-clamp-2">
        {ticket.title}
      </p>
      {ticket.description?.trim() ? (
        <p className="mt-1 text-xs leading-relaxed text-muted-foreground line-clamp-2">
          {ticket.description}
        </p>
      ) : null}
      <div className="mt-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="flex items-center gap-1 text-[11px] text-muted-foreground">
            <MessageSquare className="h-3 w-3" />
            {ticket.commentCount ?? 0}
          </span>
          {ticket.deadline && (
            <span
              className={cn(
                "flex items-center gap-1 text-[11px]",
                isOverdue ? "text-destructive" : "text-muted-foreground",
              )}
            >
              <Calendar className="h-3 w-3" />
              {format(new Date(ticket.deadline), "MMM d")}
            </span>
          )}
        </div>
        {assignee && (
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
        )}
      </div>
    </div>
  );
};
