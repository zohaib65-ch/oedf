"use client";

import { cn } from "cn";
import { CloudUploadIcon, LoaderCircleIcon } from "lucide-react";
import { useState, type ComponentProps } from "react";

import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";

interface FileDropzoneProps extends Omit<ComponentProps<typeof Input>, "type" | "onChange"> {
  /** The formats and size, shown under the call to action, such as "PDF or DOCX, up to 5 MB". */
  summary: string;
  /** The id the input's `aria-describedby` points to, given to the summary. */
  summaryId: string;
  /** Upload progress from 0 to 100 while a file uploads. */
  progress?: number;
  /** For the progress bar's accessible name. */
  label: string;
  onFile: (file: File | undefined) => void;
}

/**
 * The area a file is chosen in: click or tap it, or drop a file on it. The real file input covers
 * the whole area, invisible, so clicking, dropping and the keyboard all work as the browser's own.
 */
export function FileDropzone({
  summary,
  summaryId,
  progress,
  label,
  onFile,
  disabled,
  className,
  ...inputProps
}: FileDropzoneProps) {
  const [isDragging, setIsDragging] = useState(false);
  const isUploading = progress !== undefined;

  return (
    <div
      className={cn(
        "relative flex flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed border-input bg-muted/40 px-4 py-6 text-center transition-colors",
        "focus-within:border-primary focus-within:ring-[3px] focus-within:ring-ring/50 hover:border-primary/60 hover:bg-muted/70",
        isDragging && "border-primary bg-primary/5",
        "has-aria-invalid:border-destructive",
        isUploading && "pointer-events-none",
        className,
      )}
    >
      {isUploading ? (
        <div
          className="flex w-full max-w-xs flex-col items-center gap-2"
          role="status"
          aria-live="polite"
        >
          <LoaderCircleIcon className="size-6 animate-spin text-primary" aria-hidden="true" />
          <p className="text-sm font-medium">Uploading… {progress}%</p>
          <Progress value={progress} aria-label={`Uploading ${label}`} />
        </div>
      ) : (
        <>
          <span className="flex size-10 items-center justify-center rounded-full bg-background shadow-xs">
            <CloudUploadIcon className="size-5 text-primary" aria-hidden="true" />
          </span>
          <p className="text-sm">
            <span className="font-semibold text-primary">Click to upload</span>{" "}
            <span className="text-muted-foreground">or drag and drop</span>
          </p>
          <p id={summaryId} className="max-w-md text-xs text-muted-foreground">
            {summary}
          </p>
        </>
      )}
      <Input
        {...inputProps}
        type="file"
        disabled={disabled ?? isUploading}
        onChange={(event) => {
          setIsDragging(false);
          onFile(event.target.files?.[0]);
        }}
        onDragEnter={() => {
          setIsDragging(true);
        }}
        onDragLeave={() => {
          setIsDragging(false);
        }}
        className="absolute inset-0 h-full w-full cursor-pointer opacity-0 disabled:cursor-not-allowed"
      />
    </div>
  );
}
