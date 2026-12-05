import * as T from "@radix-ui/react-tabs";
import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

export const Tabs = T.Root;
export const TabsContent = T.Content;
export function TabsList({ className, ...p }: ComponentProps<typeof T.List>) {
  return <T.List className={cn("inline-flex gap-1 border-b border-line", className)} {...p} />;
}
export function TabsTrigger({ className, ...p }: ComponentProps<typeof T.Trigger>) {
  return (
    <T.Trigger
      className={cn(
        "-mb-px cursor-pointer border-b-2 border-transparent px-2 pb-2 text-[13px] font-medium text-muted transition-colors hover:text-ink focus-visible:outline-none focus-visible:text-accent data-[state=active]:border-ink data-[state=active]:text-ink",
        className,
      )}
      {...p}
    />
  );
}
