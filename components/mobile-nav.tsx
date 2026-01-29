"use client";

import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { AppSidebar } from "@/components/app-sidebar"; // Import the client component
import { Button } from "@/components/ui/button";
import { Menu } from "lucide-react";
import { useState } from "react";
import { usePathname } from "next/navigation";
import { useEffect } from "react";

export function MobileNav() {
    const [open, setOpen] = useState(false);
    const pathname = usePathname();

    // Close sheet on route change
    useEffect(() => {
        setOpen(false);
    }, [pathname]);

    return (
        <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger asChild>
                <Button variant="ghost" size="icon" className="md:hidden text-white/70 hover:text-white hover:bg-white/10">
                    <Menu className="w-5 h-5" />
                </Button>
            </SheetTrigger>
            <SheetContent side="left" className="p-0 border-r border-white/10 bg-black text-white w-[280px]">
                {/* 
                  Directly using AppSidebar here. 
                  Since AppSidebar is a client component, it works fine.
                  We pass mobile={true} to hide the collapse toggle.
                */}
                <AppSidebar className="h-full border-none rounded-none shadow-none" mobile={true} />
            </SheetContent>
        </Sheet>
    );
}
