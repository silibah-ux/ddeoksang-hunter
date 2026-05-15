"use client";

import { useState } from "react";
import { Input } from "@/components/ui/input";
import { useLocale } from "@/lib/i18n/context";

interface SearchBarProps {
  value: string;
  onChange: (value: string) => void;
  onSearch: (query: string) => void;
}

export function SearchBar({ value, onChange, onSearch }: SearchBarProps) {
  const [localValue, setLocalValue] = useState(value);
  const { t } = useLocale();

  const handleSubmit = () => {
    onChange(localValue);
    onSearch(localValue);
  };

  return (
    <div className="relative">
      <button
        onClick={handleSubmit}
        className="absolute left-4 top-1/2 -translate-y-1/2 text-[rgba(255,255,255,0.25)] transition-colors hover:text-white"
      >
        <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
          />
        </svg>
      </button>
      <Input
        type="text"
        placeholder={t.search.placeholder}
        value={localValue}
        onChange={(e) => setLocalValue(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter") handleSubmit();
        }}
        className="h-12 rounded-xl border-[rgba(255,255,255,0.06)] bg-[rgba(255,255,255,0.03)] pl-12 pr-4 text-base text-white placeholder:text-[rgba(255,255,255,0.25)] focus:border-accent-red/40 focus:ring-accent-red/20"
      />
    </div>
  );
}
