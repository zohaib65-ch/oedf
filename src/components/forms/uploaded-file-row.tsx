import { CheckCircle2Icon, FileIcon, FileTextIcon, ImageIcon, Trash2Icon } from "lucide-react";

import { Button } from "@/components/ui/button";

const IMAGE_EXTENSIONS = new Set(["jpg", "jpeg", "png", "webp"]);

function FileTypeIcon({ name }: { name: string }) {
  const extension = name.split(".").pop()?.toLowerCase() ?? "";
  const Icon = IMAGE_EXTENSIONS.has(extension)
    ? ImageIcon
    : extension === "pdf"
      ? FileTextIcon
      : FileIcon;
  return <Icon className="size-5 text-primary" aria-hidden="true" />;
}

interface UploadedFileRowProps {
  name: string;
  onRemove: () => void;
}

/** An uploaded file: its type, name and a confirmation, with a button to remove it. */
export function UploadedFileRow({ name, onRemove }: UploadedFileRowProps) {
  const extension = name.split(".").pop()?.toUpperCase() ?? "";
  return (
    <div className="flex items-center gap-3 rounded-lg border border-input bg-background p-3 shadow-xs">
      <span className="flex size-10 shrink-0 items-center justify-center rounded-md bg-primary/10">
        <FileTypeIcon name={name} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-medium">{name}</span>
        <span className="flex items-center gap-1 text-xs text-muted-foreground">
          <CheckCircle2Icon className="size-3.5 text-gold-text" aria-hidden="true" />
          {extension ? `${extension} · ` : ""}Uploaded
        </span>
      </span>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        className="shrink-0 text-muted-foreground hover:text-destructive"
        onClick={onRemove}
      >
        <Trash2Icon aria-hidden="true" />
        <span className="sr-only">Remove {name}</span>
      </Button>
    </div>
  );
}
