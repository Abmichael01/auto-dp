// 'use client'; removed to allow server component data fetching

import Link from "next/link";

import { prisma } from "@/lib/db";
import { Plus } from "lucide-react";
import { redeployApp } from "@/app/actions";
import { ShinyButton } from "@/components/shiny-button";

// Separate Client Component for Charts and Stats
import { ProjectsGrid } from "@/components/projects-grid";
import { DashboardStats } from "@/components/dashboard-stats";



// Force dynamic
export const dynamic = 'force-dynamic';

export default async function Home() {
  const projects = await prisma.project.findMany({
    orderBy: { createdAt: 'desc' }
  });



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
      <DashboardStats />

      <div className="space-y-4">
        <h1 className="text-xl font-semibold tracking-tight px-1">Deployments</h1>
        <ProjectsGrid initialProjects={projects} redeployApp={redeployApp} />
      </div>
    </div>
  );
}
