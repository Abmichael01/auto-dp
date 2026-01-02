import { AppSidebar } from "@/components/app-sidebar"

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen w-full bg-black p-5 gap-5 items-start">
         <aside className="sticky top-5 h-[calc(100vh-2.5rem)] flex-shrink-0 z-10 w-fit hidden md:block">
             <AppSidebar />
         </aside>
         <main className="flex-1 min-h-[calc(100vh-2.5rem)] rounded-2xl border border-white/20 bg-black/50 overflow-hidden relative flex flex-col shadow-2xl z-0 backdrop-blur-xl">
            <div className="flex-1 overflow-auto p-6 scrollbar-hide">
                {children}
            </div>
         </main>
    </div>
  )
}
