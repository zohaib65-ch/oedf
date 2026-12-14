"use client";

import { ArrowDownIcon, ArrowUpIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { StatusBadge } from "@/components/portal/status-badge";
import { Button } from "@/components/ui/button";
import { ListItemDialog } from "@/features/list-management/list-item-dialog";
import { apiPatch } from "@/lib/api/client";
import { toastApiError, useApiAction } from "@/lib/api/use-api-action";
import type { ListKey } from "@/lib/constants/lists";

interface ListItem {
  id: string;
  name: string;
  categoryId: string;
  description: string;
  eligibility: string;
  duration: string;
  isActive: boolean;
}

interface ListItemGroupProps {
  list: ListKey;
  noun: string;
  /** The category these items share ("" for a list without categories). */
  categoryId: string;
  items: readonly ListItem[];
  categories?: readonly { value: string; label: string }[];
  hasDetails: boolean;
}

/** One list's items (or one category's) in their form order, to move, edit, activate or deactivate. */
export function ListItemGroup({
  list,
  noun,
  categoryId,
  items,
  categories,
  hasDetails,
}: ListItemGroupProps) {
  const router = useRouter();
  const { run, isPending } = useApiAction(async (change: () => Promise<unknown>) => {
    await change();
  });

  const save = (change: () => Promise<unknown>, message: string) => {
    run(change)
      .then(() => {
        toast.success(message);
        router.refresh();
      })
      .catch(toastApiError);
  };

  const move = (index: number, offset: -1 | 1) => {
    const ids = items.map((item) => item.id);
    const [moved] = ids.splice(index, 1);
    if (!moved) {
      return;
    }
    ids.splice(index + offset, 0, moved);
    save(() => apiPatch("/lists/order", { list, categoryId, ids }), "Order saved.");
  };

  if (items.length === 0) {
    return <p className="text-sm text-muted-foreground">Nothing here yet.</p>;
  }

  return (
    <ol className="divide-y divide-border">
      {items.map((item, index) => (
        <li key={item.id} className="flex flex-wrap items-start justify-between gap-3 py-3">
          <div className="min-w-0 flex-1 space-y-1">
            <p className="font-medium break-words">{item.name}</p>
            {hasDetails ? (
              <p className="text-sm text-muted-foreground">
                {item.duration} · {item.eligibility}
              </p>
            ) : null}
            <StatusBadge
              label={item.isActive ? "Active" : "Inactive"}
              tone={item.isActive ? "positive" : "closed"}
            />
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={index === 0 || isPending}
              onClick={() => {
                move(index, -1);
              }}
            >
              <ArrowUpIcon aria-hidden="true" />
              <span className="sr-only">Move “{item.name}” up</span>
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={index === items.length - 1 || isPending}
              onClick={() => {
                move(index, 1);
              }}
            >
              <ArrowDownIcon aria-hidden="true" />
              <span className="sr-only">Move “{item.name}” down</span>
            </Button>
            <ListItemDialog
              list={list}
              noun={noun}
              item={item}
              hasDetails={hasDetails}
              {...(categories ? { categories } : {})}
            />
            <Button
              variant="outline"
              size="sm"
              disabled={isPending}
              onClick={() => {
                const { id, ...fields } = item;
                save(
                  () => apiPatch(`/lists/${id}`, { ...fields, list, isActive: !item.isActive }),
                  item.isActive ? `The ${noun} was deactivated.` : `The ${noun} was activated.`,
                );
              }}
            >
              {item.isActive ? "Deactivate" : "Activate"}
              <span className="sr-only"> “{item.name}”</span>
            </Button>
          </div>
        </li>
      ))}
    </ol>
  );
}
