"use client";

import { Doc, Id } from "@/convex/_generated/dataModel";
import { useMutation, useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { TicketCard } from "@/components/ticket-card";
import {
  STATUS_OPTIONS,
  statusColor,
  statusLabel,
  type TicketStatus,
} from "@/lib/ticket-utils";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Plus } from "lucide-react";
import {
  DragDropContext,
  Droppable,
  Draggable,
  type DropResult,
} from "@hello-pangea/dnd";
import { toast } from "sonner";
import { useEffect, useMemo, useRef, useState } from "react";

type TicketBoardProps = {
  tickets: Array<TicketBoardTicket>;
  workspaceId: Id<"workspaces">;
  onTicketClick: (ticketId: Id<"tickets">) => void;
  onCreateTicket: (status: TicketStatus) => void;
};

type TicketBoardTicket = Doc<"tickets"> & { commentCount?: number };
type TicketOrder = Record<TicketStatus, Array<Id<"tickets">>>;
type PendingStatusOverride = {
  sourceStatus: TicketStatus;
  destinationStatus: TicketStatus;
  operationId: number;
};

const createEmptyTicketOrder = (): TicketOrder => ({
  backlog: [],
  todo: [],
  in_progress: [],
  in_review: [],
  done: [],
  cancelled: [],
});

const buildTicketOrder = (items: Array<TicketBoardTicket>): TicketOrder => {
  const order = createEmptyTicketOrder();
  for (const ticket of items) {
    order[ticket.status as TicketStatus].push(ticket._id);
  }
  return order;
};

const reconcileTicketOrder = (
  currentOrder: TicketOrder,
  items: Array<TicketBoardTicket>,
): TicketOrder => {
  const latestOrder = buildTicketOrder(items);
  const nextOrder = createEmptyTicketOrder();

  for (const status of STATUS_OPTIONS.map((option) => option.value)) {
    const currentIds = currentOrder[status as TicketStatus];
    const latestIds = latestOrder[status as TicketStatus];
    const latestSet = new Set(latestIds);

    for (const ticketId of currentIds) {
      if (latestSet.has(ticketId)) {
        nextOrder[status as TicketStatus].push(ticketId);
      }
    }

    const usedIds = new Set(nextOrder[status as TicketStatus]);
    for (const ticketId of latestIds) {
      if (!usedIds.has(ticketId)) {
        nextOrder[status as TicketStatus].push(ticketId);
      }
    }
  }

  return nextOrder;
};

const moveTicketInOrder = (
  currentOrder: TicketOrder,
  ticketId: Id<"tickets">,
  sourceStatus: TicketStatus,
  destinationStatus: TicketStatus,
  destinationIndex: number,
): TicketOrder => {
  const sourceIds = [...currentOrder[sourceStatus]];
  const sourceIndex = sourceIds.indexOf(ticketId);
  if (sourceIndex === -1) return currentOrder;

  sourceIds.splice(sourceIndex, 1);

  const destinationIds =
    sourceStatus === destinationStatus
      ? sourceIds
      : [...currentOrder[destinationStatus]];
  const boundedDestinationIndex = Math.max(
    0,
    Math.min(destinationIndex, destinationIds.length),
  );
  destinationIds.splice(boundedDestinationIndex, 0, ticketId);

  if (sourceStatus === destinationStatus) {
    return {
      ...currentOrder,
      [sourceStatus]: destinationIds,
    };
  }

  return {
    ...currentOrder,
    [sourceStatus]: sourceIds,
    [destinationStatus]: destinationIds,
  };
};

export const TicketBoard = ({
  tickets,
  workspaceId,
  onTicketClick,
  onCreateTicket,
}: TicketBoardProps) => {
  const members = useQuery(api.workspaces.getMembers, { workspaceId });
  const updateTicket = useMutation(api.tickets.update);
  const [ticketOrder, setTicketOrder] = useState<TicketOrder>(() =>
    buildTicketOrder(tickets),
  );
  const [pendingStatusOverrides, setPendingStatusOverrides] = useState<
    Partial<Record<Id<"tickets">, PendingStatusOverride>>
  >({});
  const operationCounterRef = useRef(0);
  const ticketOrderRef = useRef(ticketOrder);
  ticketOrderRef.current = ticketOrder;

  const resolvedTickets = useMemo(() => {
    return tickets.map((ticket) => {
      const pendingOverride = pendingStatusOverrides[ticket._id];
      if (!pendingOverride) return ticket;
      return {
        ...ticket,
        status: pendingOverride.destinationStatus,
      };
    });
  }, [pendingStatusOverrides, tickets]);

  useEffect(() => {
    setTicketOrder((currentOrder) => reconcileTicketOrder(currentOrder, tickets));
  }, [tickets]);

  useEffect(() => {
    setPendingStatusOverrides((currentOverrides) => {
      const hasEntries = Object.keys(currentOverrides).length > 0;
      if (!hasEntries) return currentOverrides;

      const ticketStatusMap = new Map(tickets.map((ticket) => [ticket._id, ticket.status]));
      const nextOverrides: Partial<Record<Id<"tickets">, PendingStatusOverride>> = {};
      let changed = false;

      for (const [ticketId, override] of Object.entries(currentOverrides) as Array<
        [Id<"tickets">, PendingStatusOverride]
      >) {
        const currentStatus = ticketStatusMap.get(ticketId);
        if (!currentStatus || currentStatus === override.destinationStatus) {
          changed = true;
          continue;
        }
        nextOverrides[ticketId] = override;
      }

      return changed ? nextOverrides : currentOverrides;
    });
  }, [tickets]);

  const memberMap = new Map(
    members?.map((m) => [
      m.userId,
      { name: m.name, imageUrl: m.imageUrl },
    ]) ?? [],
  );

  const columns = useMemo(() => {
    const ticketMap = new Map(resolvedTickets.map((ticket) => [ticket._id, ticket]));

    return STATUS_OPTIONS.map((status) => {
      const statusValue = status.value as TicketStatus;
      const orderedIds = ticketOrder[statusValue] ?? [];
      const orderedTickets = orderedIds
        .map((ticketId) => ticketMap.get(ticketId))
        .filter(
          (ticket): ticket is TicketBoardTicket =>
            !!ticket && ticket.status === statusValue,
        );

      const usedIds = new Set(orderedTickets.map((ticket) => ticket._id));
      for (const ticket of resolvedTickets) {
        if (ticket.status === statusValue && !usedIds.has(ticket._id)) {
          orderedTickets.push(ticket);
        }
      }

      return {
        ...status,
        tickets: orderedTickets,
      };
    });
  }, [resolvedTickets, ticketOrder]);

  const handleDragEnd = async (result: DropResult) => {
    if (!result.destination) return;
    const ticketId = result.draggableId as Id<"tickets">;
    const newStatus = result.destination.droppableId as TicketStatus;
    const sourceStatus = result.source.droppableId as TicketStatus;
    const destinationIndex = result.destination.index;
    const previousOrder = ticketOrderRef.current;

    const nextOrder = moveTicketInOrder(
      previousOrder,
      ticketId,
      sourceStatus,
      newStatus,
      destinationIndex,
    );
    if (nextOrder !== previousOrder) {
      setTicketOrder(nextOrder);
    }

    if (newStatus === sourceStatus) return;
    operationCounterRef.current += 1;
    const operationId = operationCounterRef.current;

    setPendingStatusOverrides((currentOverrides) => ({
      ...currentOverrides,
      [ticketId]: {
        sourceStatus,
        destinationStatus: newStatus,
        operationId,
      },
    }));

    try {
      await updateTicket({ ticketId, status: newStatus });
    } catch {
      let shouldRollbackOrder = false;
      setPendingStatusOverrides((currentOverrides) => {
        const currentOverride = currentOverrides[ticketId];
        if (!currentOverride || currentOverride.operationId !== operationId) {
          return currentOverrides;
        }

        const nextOverrides = { ...currentOverrides };
        delete nextOverrides[ticketId];
        shouldRollbackOrder = true;
        return nextOverrides;
      });

      if (shouldRollbackOrder) {
        setTicketOrder(previousOrder);
      }
      toast.error("Failed to update ticket status");
    }
  };

  return (
    <DragDropContext onDragEnd={handleDragEnd}>
      <div className="flex items-start gap-4 overflow-x-auto pb-4">
        {columns.map((column) => (
          <Droppable key={column.value} droppableId={column.value}>
            {(provided, snapshot) => (
              <div
                className={cn(
                  "flex w-72 shrink-0 flex-col rounded-xl border border-border/70 bg-muted/20 p-3 shadow-sm transition-all",
                  snapshot.isDraggingOver &&
                    "border-primary/40 bg-muted/35 shadow-md ring-1 ring-primary/20",
                )}
              >
                <div className="mb-3 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span
                      className={cn(
                        "rounded-full px-2.5 py-0.5 text-[11px] font-semibold",
                        statusColor[column.value as TicketStatus],
                      )}
                    >
                      {statusLabel(column.value as TicketStatus)}
                    </span>
                    <span className="rounded-full bg-background px-2 py-0.5 text-[11px] text-muted-foreground">
                      {column.tickets.length}
                    </span>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-7 w-7 rounded-md text-muted-foreground hover:bg-background hover:text-foreground"
                    onClick={() =>
                      onCreateTicket(column.value as TicketStatus)
                    }
                  >
                    <Plus className="h-3 w-3" />
                  </Button>
                </div>
                <div
                  ref={provided.innerRef}
                  {...provided.droppableProps}
                  className={cn(
                    "flex min-h-8 flex-col gap-2 rounded-lg transition-colors",
                    snapshot.isDraggingOver && "bg-background/60",
                  )}
                >
                  {column.tickets.map((ticket, index) => (
                    <Draggable
                      key={ticket._id}
                      draggableId={ticket._id}
                      index={index}
                    >
                      {(provided, snapshot) => (
                        <div
                          ref={provided.innerRef}
                          {...provided.draggableProps}
                          {...provided.dragHandleProps}
                          className="rounded-lg border border-transparent bg-background/70 p-0.5"
                          style={{
                            ...provided.draggableProps.style,
                            willChange: "transform",
                          }}
                        >
                          <TicketCard
                            ticket={ticket}
                            assignee={
                              ticket.assigneeId
                                ? memberMap.get(ticket.assigneeId)
                                : null
                            }
                            onClick={() => onTicketClick(ticket._id)}
                            isDragging={snapshot.isDragging}
                          />
                        </div>
                      )}
                    </Draggable>
                  ))}
                  {provided.placeholder}
                </div>
              </div>
            )}
          </Droppable>
        ))}
      </div>
    </DragDropContext>
  );
};
