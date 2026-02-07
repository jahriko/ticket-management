"use client";

import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { Id } from "@/convex/_generated/dataModel";
import { useParams, usePathname } from "next/navigation";
import Link from "next/link";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import {
  Building2,
  FolderKanban,
  Settings,
  LayoutDashboard,
  Plus,
  ChevronsUpDown,
} from "lucide-react";
import { UserButton } from "@clerk/nextjs";
import { CreateProjectDialog } from "@/components/create-project-dialog";
import { useState } from "react";

export const AppSidebar = () => {
  const params = useParams();
  const pathname = usePathname();
  const workspaceId = params.workspaceId as Id<"workspaces"> | undefined;
  const projectId = params.projectId as Id<"projects"> | undefined;

  const workspace = useQuery(
    api.workspaces.get,
    workspaceId ? { workspaceId } : "skip",
  );
  const workspaces = useQuery(api.workspaces.list);
  const projects = useQuery(
    api.projects.list,
    workspaceId ? { workspaceId } : "skip",
  );
  const [createProjectOpen, setCreateProjectOpen] = useState(false);

  return (
    <Sidebar>
      <SidebarHeader className="border-b px-3 py-3">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="ghost"
              className="w-full justify-between px-2 font-semibold"
            >
              <span className="flex items-center gap-2 truncate">
                <Building2 className="h-4 w-4 shrink-0" />
                <span className="truncate">
                  {workspace?.name ?? "Loading..."}
                </span>
              </span>
              <ChevronsUpDown className="h-4 w-4 shrink-0 text-muted-foreground" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="w-56">
            {workspaces?.map((ws) => (
              <DropdownMenuItem key={ws._id} asChild>
                <Link href={`/workspace/${ws._id}`}>
                  <Building2 className="mr-2 h-4 w-4" />
                  {ws.name}
                </Link>
              </DropdownMenuItem>
            ))}
            <DropdownMenuItem asChild>
              <Link href="/workspace">
                <Plus className="mr-2 h-4 w-4" />
                New Workspace
              </Link>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupContent>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton
                  asChild
                  isActive={
                    pathname === `/workspace/${workspaceId}`
                  }
                >
                  <Link href={`/workspace/${workspaceId}`}>
                    <LayoutDashboard className="h-4 w-4" />
                    Dashboard
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
              <SidebarMenuItem>
                <SidebarMenuButton
                  asChild
                  isActive={pathname.includes("/settings")}
                >
                  <Link href={`/workspace/${workspaceId}/settings`}>
                    <Settings className="h-4 w-4" />
                    Settings
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        <SidebarGroup>
          <SidebarGroupLabel className="flex items-center justify-between">
            <span>Projects</span>
            <Button
              variant="ghost"
              size="icon"
              className="h-5 w-5"
              onClick={() => setCreateProjectOpen(true)}
            >
              <Plus className="h-3 w-3" />
            </Button>
          </SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {projects?.map((project) => (
                <SidebarMenuItem key={project._id}>
                  <SidebarMenuButton
                    asChild
                    isActive={projectId === project._id}
                  >
                    <Link
                      href={`/workspace/${workspaceId}/project/${project._id}`}
                    >
                      <FolderKanban className="h-4 w-4" />
                      <span className="truncate">
                        {project.icon ? `${project.icon} ` : ""}
                        {project.name}
                      </span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
              {projects?.length === 0 && (
                <p className="px-3 py-2 text-xs text-muted-foreground">
                  No projects yet
                </p>
              )}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter className="border-t p-3">
        <div className="flex items-center gap-3">
          <UserButton />
          <span className="truncate text-sm text-muted-foreground">
            Account
          </span>
        </div>
      </SidebarFooter>

      {workspaceId && (
        <CreateProjectDialog
          workspaceId={workspaceId}
          open={createProjectOpen}
          onOpenChange={setCreateProjectOpen}
        />
      )}
    </Sidebar>
  );
};
