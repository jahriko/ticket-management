"use client";

import { useQuery, useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";
import { Id } from "@/convex/_generated/dataModel";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Calendar } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { CalendarIcon, Trash2 } from "lucide-react";
import { format } from "date-fns";
import { cn } from "@/lib/utils";
import {
  STATUS_OPTIONS,
  PRIORITY_OPTIONS,
  statusColor,
  type TicketStatus,
  // type TicketPriority,
} from "@/lib/ticket-utils";
import { CommentList } from "@/components/comment-list";
import { AttachmentList } from "@/components/attachment-list";
import { useState, type KeyboardEvent } from "react";
import { toast } from "sonner";

type TicketDetailPanelProps = {
  ticketId: Id<"tickets"> | null;
  workspaceId: Id<"workspaces">;
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

export const TicketDetailPanel = ({
  ticketId,
  workspaceId,
  open,
  onOpenChange,
}: TicketDetailPanelProps) => {
  const ticket = useQuery(
    api.tickets.get,
    ticketId ? { ticketId } : "skip",
  );
  const members = useQuery(api.workspaces.getMembers, { workspaceId });
  const updateTicket = useMutation(api.tickets.update);
  const removeTicket = useMutation(api.tickets.remove);

  const [isEditingTitle, setIsEditingTitle] = useState(false);
  const [isEditingDescription, setIsEditingDescription] = useState(false);
  const [editTitle, setEditTitle] = useState("");
  const [editDescription, setEditDescription] = useState("");

  const handleStartTitleEdit = () => {
    if (!ticket) return;
    setEditTitle(ticket.title);
    setIsEditingTitle(true);
    setIsEditingDescription(false);
  };

  const handleSaveTitle = async (nextTitle: string) => {
    if (!ticketId) return;
    try {
      await updateTicket({
        ticketId,
        title: nextTitle.trim(),
      });
      setIsEditingTitle(false);
      toast.success("Ticket updated");
    } catch {
      toast.error("Failed to update ticket");
    }
  };

  const handleTitleBlur = async () => {
    if (!ticket) return;
    const nextTitle = editTitle.trim();
    if (!nextTitle || nextTitle === ticket.title) {
      setIsEditingTitle(false);
      setEditTitle("");
      return;
    }
    await handleSaveTitle(nextTitle);
  };

  const handleTitleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Enter") {
      event.currentTarget.blur();
    }
    if (event.key === "Escape") {
      setIsEditingTitle(false);
      setEditTitle("");
    }
  };

  const handleStartDescriptionEdit = () => {
    if (!ticket) return;
    setEditDescription(ticket.description ?? "");
    setIsEditingDescription(true);
    setIsEditingTitle(false);
  };

  const handleSaveDescription = async (nextDescription: string) => {
    if (!ticketId) return;
    try {
      await updateTicket({
        ticketId,
        description: nextDescription.trim() || undefined,
      });
      setIsEditingDescription(false);
      toast.success("Ticket updated");
    } catch {
      toast.error("Failed to update ticket");
    }
  };

  const handleDescriptionBlur = async () => {
    if (!ticket) return;
    const nextDescription = editDescription.trim();
    const currentDescription = ticket.description?.trim() ?? "";
    if (nextDescription === currentDescription) {
      setIsEditingDescription(false);
      setEditDescription("");
      return;
    }
    await handleSaveDescription(nextDescription);
  };

  const handleFieldUpdate = async (field: string, value: unknown) => {
    if (!ticketId) return;
    try {
      await updateTicket({
        ticketId,
        [field]: value,
      } as Parameters<typeof updateTicket>[0]);
    } catch {
      toast.error(`Failed to update ${field}`);
    }
  };

  const handleDelete = async () => {
    if (!ticketId) return;
    try {
      await removeTicket({ ticketId });
      onOpenChange(false);
      toast.success("Ticket deleted");
    } catch {
      toast.error("Failed to delete ticket");
    }
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full overflow-y-auto px-4 py-6 sm:max-w-lg sm:px-6">
        {!ticket ? (
          <div className="space-y-4">
            <Skeleton className="h-6 w-48" />
            <Skeleton className="h-20 w-full" />
          </div>
        ) : (
          <div className="flex h-full flex-col">
            <SheetHeader className="space-y-4">
              <div className="flex items-center justify-between gap-3">
                <Badge
                  variant="secondary"
                  className={cn(
                    "rounded-full px-2.5 py-0.5 text-[11px] font-semibold",
                    statusColor[ticket.status as TicketStatus],
                  )}
                >
                  #{ticket.ticketNumber}
                </Badge>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={handleDelete}
                  className="text-destructive"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
              <div className="space-y-3">
                {isEditingTitle ? (
                  <div className="space-y-2">
                    <Input
                      value={editTitle}
                      onChange={(e) => setEditTitle(e.target.value)}
                      onBlur={handleTitleBlur}
                      onKeyDown={handleTitleKeyDown}
                      autoFocus
                    />
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={handleStartTitleEdit}
                    className="w-full cursor-text rounded-md p-2 text-left hover:bg-muted/50"
                  >
                    <SheetTitle className="text-left text-lg">
                      {ticket.title}
                    </SheetTitle>
                  </button>
                )}

                {isEditingDescription ? (
                  <div className="space-y-2">
                    <Textarea
                      value={editDescription}
                      onChange={(e) => setEditDescription(e.target.value)}
                      rows={4}
                      onBlur={handleDescriptionBlur}
                      autoFocus
                    />
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={handleStartDescriptionEdit}
                    className="w-full cursor-text rounded-md p-2 text-left hover:bg-muted/50"
                  >
                    {ticket.description ? (
                      <p className="text-sm text-muted-foreground whitespace-pre-wrap">
                        {ticket.description}
                      </p>
                    ) : (
                      <p className="text-sm text-muted-foreground">
                        Add a description
                      </p>
                    )}
                  </button>
                )}
              </div>
            </SheetHeader>

            <Separator className="my-6 -mx-4 sm:-mx-6" />

            <div className="space-y-5">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label className="text-xs text-muted-foreground">
                    Status
                  </Label>
                  <Select
                    value={ticket.status}
                    onValueChange={(v) => handleFieldUpdate("status", v)}
                  >
                    <SelectTrigger className="h-8">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {STATUS_OPTIONS.map((s) => (
                        <SelectItem key={s.value} value={s.value}>
                          {s.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs text-muted-foreground">
                    Priority
                  </Label>
                  <Select
                    value={ticket.priority}
                    onValueChange={(v) => handleFieldUpdate("priority", v)}
                  >
                    <SelectTrigger className="h-8">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {PRIORITY_OPTIONS.map((p) => (
                        <SelectItem key={p.value} value={p.value}>
                          {p.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label className="text-xs text-muted-foreground">
                    Assignee
                  </Label>
                  <Select
                    value={ticket.assigneeId ?? "unassigned"}
                    onValueChange={(v) =>
                      handleFieldUpdate(
                        "assigneeId",
                        v === "unassigned" ? undefined : v,
                      )
                    }
                  >
                    <SelectTrigger className="h-8">
                      <SelectValue placeholder="Unassigned" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="unassigned">Unassigned</SelectItem>
                      {members?.map((m) => (
                        <SelectItem key={m.userId} value={m.userId}>
                          {m.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs text-muted-foreground">
                    Deadline
                  </Label>
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button
                        variant="outline"
                        className={cn(
                          "h-8 w-full justify-start text-left text-xs font-normal",
                          !ticket.deadline && "text-muted-foreground",
                        )}
                      >
                        <CalendarIcon className="mr-2 h-3 w-3" />
                        {ticket.deadline
                          ? format(new Date(ticket.deadline), "PPP")
                          : "No deadline"}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0" align="start">
                      <Calendar
                        mode="single"
                        selected={
                          ticket.deadline
                            ? new Date(ticket.deadline)
                            : undefined
                        }
                        onSelect={(date) =>
                          handleFieldUpdate(
                            "deadline",
                            date ? date.getTime() : undefined,
                          )
                        }
                      />
                    </PopoverContent>
                  </Popover>
                </div>
              </div>

              <div className="flex items-center gap-4 text-sm text-muted-foreground">
                {ticket.reporter && (
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs">Reporter:</span>
                    <Avatar className="h-4 w-4">
                      <AvatarImage src={ticket.reporter.imageUrl} />
                      <AvatarFallback className="text-[8px]">
                        {ticket.reporter.name[0]}
                      </AvatarFallback>
                    </Avatar>
                    <span className="text-xs">{ticket.reporter.name}</span>
                  </div>
                )}
              </div>
            </div>

            <Separator className="my-6 -mx-4 sm:-mx-6" />

            {ticketId && (
              <div>
                <AttachmentList ticketId={ticketId} />
              </div>
            )}

            <Separator className="my-6 -mx-4 sm:-mx-6" />

            {ticketId && (
              <div className="flex-1 pb-2">
                <CommentList ticketId={ticketId} />
              </div>
            )}
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
};
