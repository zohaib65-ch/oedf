import { ListOrderedIcon } from "lucide-react";
import type { Metadata } from "next";

import { ForbiddenView } from "@/components/portal/forbidden-view";
import { PageHeader } from "@/components/portal/page-header";
import { EmptyState } from "@/components/shared/empty-state";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ListItemDialog } from "@/features/list-management/list-item-dialog";
import { ListItemGroup } from "@/features/list-management/list-item-group";
import { LIST_LABELS } from "@/lib/constants/labels";
import { LIST_DEFINITIONS } from "@/lib/constants/lists";
import { checkPagePermission } from "@/server/auth/session";
import { getManagedListItems, managedLists } from "@/server/services/list.service";

export const metadata: Metadata = { title: "Lists" };

export default async function ListsPage() {
  const access = await checkPagePermission("lists:manage");
  if (!access.isAllowed) {
    return <ForbiddenView />;
  }
  const lists = managedLists(access.staff);
  const items = await getManagedListItems(access.staff);

  return (
    <>
      <PageHeader
        title="Lists"
        description="The choices your office's forms offer, such as the course catalogue. Forms show active items in this order."
      />
      {lists.length === 0 ? (
        <EmptyState
          icon={ListOrderedIcon}
          title="No lists for your office yet"
          description="Lists appear here when one of your office's forms offers choices from a list."
        />
      ) : null}
      {lists.map((list) => {
        const definition = LIST_DEFINITIONS[list];
        const own = items.filter((item) => item.list === list);
        const { categoryList } = definition;
        const categoryItems = categoryList
          ? items.filter((item) => item.list === categoryList)
          : null;
        const categories = categoryItems?.map((category) => ({
          value: category.id,
          label: category.isActive ? category.name : `${category.name} (inactive)`,
        }));
        const hasDetails = definition.hasDetails ?? false;
        return (
          <Card key={list}>
            <CardHeader className="flex flex-wrap items-start justify-between gap-4">
              <div className="space-y-1.5">
                <CardTitle>
                  <h2>{LIST_LABELS[list]}</h2>
                </CardTitle>
                <CardDescription>{definition.description}</CardDescription>
              </div>
              <ListItemDialog
                list={list}
                noun={definition.noun}
                hasDetails={hasDetails}
                {...(categories ? { categories } : {})}
              />
            </CardHeader>
            <CardContent className="space-y-6">
              {categoryList && categories && categoryItems ? (
                categoryItems.length === 0 ? (
                  <p className="text-sm text-muted-foreground">
                    Add a {LIST_DEFINITIONS[categoryList].noun} to {LIST_LABELS[categoryList]}{" "}
                    first.
                  </p>
                ) : (
                  categoryItems.map((category) => (
                    <section key={category.id} className="space-y-2">
                      <h3 className="font-semibold text-foreground">{category.name}</h3>
                      <ListItemGroup
                        list={list}
                        noun={definition.noun}
                        categoryId={category.id}
                        items={own.filter((item) => item.categoryId === category.id)}
                        categories={categories}
                        hasDetails={hasDetails}
                      />
                    </section>
                  ))
                )
              ) : (
                <ListItemGroup
                  list={list}
                  noun={definition.noun}
                  categoryId=""
                  items={own}
                  hasDetails={hasDetails}
                />
              )}
            </CardContent>
          </Card>
        );
      })}
    </>
  );
}
