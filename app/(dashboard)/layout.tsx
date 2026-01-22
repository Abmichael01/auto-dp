import LayoutWrapper from "@/components/layout-wrapper";
import { auth } from "@/auth";
import { redirect } from "next/navigation";

export default async function DashboardLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    const session = await auth();

    // Check if system is set up
    const { prisma } = await import("@/lib/db");
    const rootSetup = await prisma.globalSetting.findFirst({ where: { key: 'ROOT_PASSWORD' } });

    if (!rootSetup) {
        redirect('/setup');
    }

    if (!session?.user) {
        redirect('/login');
    }

    return (
        <LayoutWrapper>{children}</LayoutWrapper>
    );
}
