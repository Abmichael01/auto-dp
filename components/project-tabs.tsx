
"use client";

import { Tabs } from "@/components/ui/tabs";
import { useRouter, usePathname, useSearchParams } from "next/navigation";

interface ProjectTabsProps {
  defaultValue: string;
  children: React.ReactNode;
  className?: string;
}

export function ProjectTabs({ defaultValue, children, className }: ProjectTabsProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  // Controlled state: logic determined by URL, falling back to default
  const activeTab = searchParams?.get("tab") || defaultValue;

  const onValueChange = (value: string) => {
    // Create new URLSearchParams to preserve other params if any (though unlikely here)
    const params = new URLSearchParams(searchParams?.toString());
    params.set("tab", value);

    // Replace URL without scrolling
    router.replace(`${pathname}?${params.toString()}`, { scroll: false });
  };

  return (
    <Tabs
      value={activeTab}
      onValueChange={onValueChange}
      className={className}
    >
      {children}
    </Tabs>
  );
}
