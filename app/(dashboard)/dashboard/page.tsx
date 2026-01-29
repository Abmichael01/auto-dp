// 'use client'; removed to allow server component data fetching

import Link from "next/link";

import { prisma } from "@/lib/db";
import { Plus } from "lucide-react";
import { redeployApp } from "@/app/actions";
import { ShinyButton } from "@/components/shiny-button";

// Separate Client Component for Charts and Stats
import { ErrorBoundary } from "@/components/error-boundary";
import { ProjectsGrid } from "@/components/projects-grid";
import { DashboardStats } from "@/components/dashboard-stats";



// Force dynamic
export const dynamic = 'force-dynamic';

export default async function Home() {
  const projects = await prisma.project.findMany({
    orderBy: { createdAt: 'desc' },
    include: {
      deployments: {
        orderBy: { createdAt: 'desc' },
        take: 1
      }
    }
  } as any);

  // Serialize to handle Date objects for Client Component
  const serializedProjects = JSON.parse(JSON.stringify(projects));



  return (
    <div className="font-sans space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Overview</h2>
          <p className="text-muted-foreground">System status and deployed applications.</p>
        </div>
        <Link href="/deploy">
          <ShinyButton className="rounded-full">
            <Plus className="w-4 h-4 mr-2" />
            New Project
          </ShinyButton>
        </Link>
      </div>

      {/* Stats Row */}
      <ErrorBoundary>
        <DashboardStats />
      </ErrorBoundary>

      <div className="space-y-4">
        <h1 className="text-xl font-semibold tracking-tight px-1">Deployments</h1>
        <ErrorBoundary>
          <ProjectsGrid initialProjects={serializedProjects} redeployApp={redeployApp} />
        </ErrorBoundary>
      </div>
    </div>
  );
}
