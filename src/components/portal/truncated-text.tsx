"use client";

import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

interface TruncatedTextProps {
  /** Shown cut to one line. */
  text: string;
  /** The whole text, in the tooltip. Defaults to `text`. */
  fullText?: string;
}

/** Long text in a table cell, cut to one line; the whole text shows in a tooltip on hover or focus. */
export function TruncatedText({ text, fullText = text }: TruncatedTextProps) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <span
          tabIndex={0}
          className="block max-w-44 cursor-help truncate rounded-sm underline decoration-muted-foreground/50 decoration-dotted underline-offset-4"
        >
          {text}
        </span>
      </TooltipTrigger>
      <TooltipContent side="top" sideOffset={6} className="max-w-80">
        {fullText}
      </TooltipContent>
    </Tooltip>
  );
}
