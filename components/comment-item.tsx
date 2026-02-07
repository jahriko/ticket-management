"use client";

import { useQuery, useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";
import { Id } from "@/convex/_generated/dataModel";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { CommentForm } from "@/components/comment-form";
import { formatDistanceToNow } from "date-fns";
import { Reply, Trash2, ChevronDown, ChevronUp } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

type CommentData = {
  _id: Id<"comments">;
  _creationTime: number;
  ticketId: Id<"tickets">;
  authorId: Id<"users">;
  content: string;
  parentId?: Id<"comments">;
  author: {
    _id: Id<"users">;
    name: string;
    imageUrl?: string;
  };
  replyCount: number;
};

type CommentItemProps = {
  comment: CommentData;
  ticketId: Id<"tickets">;
  depth?: number;
};

export const CommentItem = ({
  comment,
  ticketId,
  depth = 0,
}: CommentItemProps) => {
  const [showReplyForm, setShowReplyForm] = useState(false);
  const [showReplies, setShowReplies] = useState(false);
  const createComment = useMutation(api.comments.create);
  const deleteComment = useMutation(api.comments.remove);
  const replies = useQuery(
    api.comments.listReplies,
    showReplies ? { parentId: comment._id } : "skip",
  );

  const handleReply = async (content: string) => {
    try {
      await createComment({
        ticketId,
        content,
        parentId: comment._id,
      });
      setShowReplyForm(false);
      setShowReplies(true);
    } catch {
      toast.error("Failed to post reply");
    }
  };

  const handleDelete = async () => {
    try {
      await deleteComment({ commentId: comment._id });
      toast.success("Comment deleted");
    } catch {
      toast.error("Failed to delete comment");
    }
  };

  return (
    <div className={depth > 0 ? "ml-6 border-l pl-4" : ""}>
      <div className="group rounded-lg p-2 hover:bg-muted/50">
        <div className="flex items-start gap-2">
          <Avatar className="h-6 w-6 shrink-0">
            <AvatarImage src={comment.author.imageUrl} />
            <AvatarFallback className="text-[10px]">
              {comment.author.name
                .split(" ")
                .map((n) => n[0])
                .join("")
                .toUpperCase()}
            </AvatarFallback>
          </Avatar>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <span className="text-xs font-medium">
                {comment.author.name}
              </span>
              <span className="text-[10px] text-muted-foreground">
                {formatDistanceToNow(new Date(comment._creationTime), {
                  addSuffix: true,
                })}
              </span>
            </div>
            <p className="mt-0.5 text-sm whitespace-pre-wrap">
              {comment.content}
            </p>
            <div className="mt-1 flex items-center gap-1">
              {depth < 2 && (
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-6 px-2 text-xs text-muted-foreground"
                  onClick={() => setShowReplyForm(!showReplyForm)}
                >
                  <Reply className="mr-1 h-3 w-3" />
                  Reply
                </Button>
              )}
              {comment.replyCount > 0 && (
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-6 px-2 text-xs text-muted-foreground"
                  onClick={() => setShowReplies(!showReplies)}
                >
                  {showReplies ? (
                    <ChevronUp className="mr-1 h-3 w-3" />
                  ) : (
                    <ChevronDown className="mr-1 h-3 w-3" />
                  )}
                  {comment.replyCount}{" "}
                  {comment.replyCount === 1 ? "reply" : "replies"}
                </Button>
              )}
              <Button
                variant="ghost"
                size="sm"
                className="h-6 px-2 text-xs text-destructive opacity-0 group-hover:opacity-100"
                onClick={handleDelete}
              >
                <Trash2 className="h-3 w-3" />
              </Button>
            </div>
          </div>
        </div>
      </div>

      {showReplyForm && (
        <div className="ml-8 mt-1">
          <CommentForm
            onSubmit={handleReply}
            placeholder="Write a reply..."
            onCancel={() => setShowReplyForm(false)}
          />
        </div>
      )}

      {showReplies && replies && (
        <div className="mt-1 space-y-1">
          {replies.map((reply) => (
            <CommentItem
              key={reply._id}
              comment={reply}
              ticketId={ticketId}
              depth={depth + 1}
            />
          ))}
        </div>
      )}
    </div>
  );
};
