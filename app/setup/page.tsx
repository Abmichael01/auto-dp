
import { SetupWizard } from "@/components/setup-wizard";

export default function SetupPage() {
    return (
        <main className="min-h-screen w-full bg-[#030303] flex items-center justify-center p-4 relative overflow-hidden">
            {/* Abstract Background Effects */}
            <div className="absolute top-[-10%] right-[-10%] w-[500px] h-[500px] bg-purple-600/10 blur-[120px] rounded-full" />
            <div className="absolute bottom-[-10%] left-[-10%] w-[500px] h-[500px] bg-green-600/10 blur-[120px] rounded-full" />

            <div className="z-10 w-full flex flex-col items-center">
                <div className="mb-12 text-center space-y-2">
                    <h1 className="text-4xl font-extrabold tracking-tighter sm:text-5xl text-white">
                        Auto<span className="text-green-500">DP</span>
                    </h1>
                    <p className="text-zinc-500 font-medium tracking-wide border rounded-full px-4 py-1 border-zinc-800 text-xs">
                        PLATFORM INITIALIZATION
                    </p>
                </div>

                <SetupWizard />
            </div>
        </main>
    );
}
