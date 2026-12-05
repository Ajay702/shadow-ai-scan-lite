import * as TT from "@radix-ui/react-tooltip";
import type { ReactNode } from "react";

export const TooltipProvider = TT.Provider;
export function Tip({ content, children }: { content: ReactNode; children: ReactNode }) {
  return (
    <TT.Root delayDuration={150}>
      <TT.Trigger asChild>{children}</TT.Trigger>
      <TT.Portal>
        <TT.Content sideOffset={6} className="z-50 max-w-xs rounded-md border border-line bg-white px-3 py-2 text-[13px] leading-relaxed text-ink shadow-sm">
          {content}
        </TT.Content>
      </TT.Portal>
    </TT.Root>
  );
}
