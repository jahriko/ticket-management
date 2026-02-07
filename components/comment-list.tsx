"use client";

import { useQuery, useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";
import { Id } from "@/convex/_generated/dataModel";
import { CommentItem } from "@/components/comment-item";
import { CommentForm } from "@/components/comment-form";
import { toast } from "sonner";
import { MessageSquare } from "lucide-react";

type CommentListProps = {
  ticketId: Id<"tickets">;
};

export const CommentList = ({ ticketId }: CommentListProps) => {
  const comments = useQuery(api.comments.list, { ticketId });
  const createComment = useMutation(api.comments.create);

  const handleSubmit = async (content: string) => {
    try {
      await createComment({ ticketId, content });
    } catch {
      toast.error("Failed to post comment");
    }
  };

  return (
    <div className="space-y-4">
      <h3 className="flex items-center gap-2 text-sm font-semibold">
        <MessageSquare className="h-4 w-4" />
        Comments
        {comments && comments.length > 0 && (
          <span className="text-muted-foreground">({comments.length})</span>
        )}
      </h3>

      <CommentForm onSubmit={handleSubmit} placeholder="Write a comment..." />

      <div className="space-y-3">
        {comments?.map((comment) => (
          <CommentItem
            key={comment._id}
            comment={comment}
            ticketId={ticketId}
          />
        ))}
        {comments?.length === 0 && (
          <p className="text-center text-xs text-muted-foreground py-4">
            No comments yet. Be the first to comment.
          </p>
        )}
      </div>
    </div>
  );
};
