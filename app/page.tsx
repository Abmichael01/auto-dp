
import { getPlatformSettings } from "@/app/actions/settings";
import { WelcomePage } from "@/components/welcome-page";
import { redirect } from "next/navigation";

// Force dynamic because we check DB state
export const dynamic = 'force-dynamic';

export default async function RootPage() {
    const settings = await getPlatformSettings();

    // If Setup is NOT complete, show Welcome Page
    if (!settings.isSetup) {
        return <WelcomePage />;
    }

    // If setup is complete, redirect to main dashboard
    redirect('/dashboard');
}
