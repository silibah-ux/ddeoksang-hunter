"use client";

import { CATEGORIES } from "@/lib/constants";
import { cn } from "@/lib/utils";
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";
import { useLabel } from "@/lib/i18n/context";

interface CategoryQuickSelectProps {
  selected: string;
  onSelect: (id: string) => void;
}

export function CategoryQuickSelect({
  selected,
  onSelect,
}: CategoryQuickSelectProps) {
  const lbl = useLabel();
  return (
    <ScrollArea className="w-full whitespace-nowrap">
      <div className="flex gap-2 pb-2">
        {CATEGORIES.map((cat) => (
          <button
            key={cat.id}
            onClick={() => onSelect(cat.id)}
            className={cn(
              "shrink-0 rounded-full px-4 py-2 text-sm font-medium transition-all",
              selected === cat.id
                ? "bg-accent-red text-white shadow-[0_0_12px_rgba(255,45,85,0.3)]"
                : "bg-[rgba(255,255,255,0.05)] text-[rgba(255,255,255,0.45)] hover:bg-[rgba(255,255,255,0.1)] hover:text-white"
            )}
          >
            {lbl(cat)}
          </button>
        ))}
      </div>
      <ScrollBar orientation="horizontal" />
    </ScrollArea>
  );
}
