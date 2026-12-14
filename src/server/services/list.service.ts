import "server-only";

import { LIST_KEYS } from "@/lib/constants/enums";
import { LIST_DEFINITIONS, type ListKey, type ListOptions } from "@/lib/constants/lists";
import { hasPermission } from "@/lib/constants/permissions";
import type { ListItemFormInput, ListOrderInput } from "@/lib/validations/list";
import type { StaffContext } from "@/server/auth/api-session";
import { AppError } from "@/server/http/errors";
import {
  createListItem as createListItemRecord,
  findListItem,
  listActiveItems,
  listItemIdsInGroup,
  listItems,
  saveListOrder,
  updateListItem as updateListItemRecord,
  type ListItemFields,
  type ListItemRecord,
} from "@/server/repositories/list-item.repository";
import { recordAudit } from "@/server/services/audit-log.service";

const ENTITY_TYPE = "ListItem";
const NOT_FOUND = "This list item could not be found.";
const DETAIL_FIELDS = ["description", "eligibility", "duration"] as const;
const DETAIL_LABELS = {
  description: "Description",
  eligibility: "Eligibility",
  duration: "Duration",
} as const satisfies Record<(typeof DETAIL_FIELDS)[number], string>;

const isObjectId = (id: string) => /^[0-9a-f]{24}$/.test(id);

/** The lists this person manages: their own office's, or every list for Super Admin. */
export function managedLists(staff: StaffContext): ListKey[] {
  if (!hasPermission(staff, "lists:manage")) {
    return [];
  }
  return LIST_KEYS.filter(
    (list) =>
      staff.role === "SUPER_ADMIN" || LIST_DEFINITIONS[list].office === staff.departmentCode,
  );
}

function assertMayManage(staff: StaffContext, list: ListKey): void {
  if (!managedLists(staff).includes(list)) {
    throw new AppError("FORBIDDEN", "Only the office's Director manages this list.");
  }
}

/** Every item of the lists this person manages, active or not, in their set order. */
export async function getManagedListItems(staff: StaffContext): Promise<ListItemRecord[]> {
  const lists = managedLists(staff);
  return lists.length > 0 ? listItems(lists) : [];
}

/**
 * The active items of every list, as the public forms offer them. An item whose category is
 * inactive is left out with it.
 */
export async function getListOptions(): Promise<ListOptions> {
  const items = await listActiveItems(LIST_KEYS);
  const activeIds = new Set(items.map((item) => item.id));
  const options = Object.fromEntries(
    LIST_KEYS.map((list): [ListKey, ListItemRecord[]] => [list, []]),
  ) as Record<ListKey, ListItemRecord[]>;
  for (const item of items) {
    if (!LIST_DEFINITIONS[item.list].categoryList || activeIds.has(item.categoryId)) {
      options[item.list].push(item);
    }
  }
  return options;
}

/** The category and details a list needs, checked against the list's definition. */
async function toFields(input: ListItemFormInput): Promise<ListItemFields> {
  const definition = LIST_DEFINITIONS[input.list];
  const fieldErrors: Record<string, string[]> = {};
  if (definition.categoryList) {
    const category = input.categoryId ? await findListItem(input.categoryId) : null;
    if (category?.list !== definition.categoryList) {
      fieldErrors.categoryId = ["Choose a category"];
    }
  }
  if (definition.hasDetails) {
    for (const key of DETAIL_FIELDS) {
      if (!input[key]) {
        fieldErrors[key] = [`${DETAIL_LABELS[key]} is required`];
      }
    }
  }
  if (Object.keys(fieldErrors).length > 0) {
    throw new AppError("VALIDATION_ERROR", "Please fix the highlighted fields.", { fieldErrors });
  }
  return {
    list: input.list,
    name: input.name,
    categoryId: definition.categoryList ? input.categoryId : "",
    description: input.description,
    eligibility: definition.hasDetails ? input.eligibility : "",
    duration: definition.hasDetails ? input.duration : "",
    isActive: input.isActive,
  };
}

async function getItem(id: string): Promise<ListItemRecord> {
  const item = isObjectId(id) ? await findListItem(id) : null;
  if (!item) {
    throw new AppError("NOT_FOUND", NOT_FOUND);
  }
  return item;
}

/** Adds an item at the end of its list (or category). Forms offer it at once when it is active. */
export async function createListItem(
  staff: StaffContext,
  input: ListItemFormInput,
): Promise<ListItemRecord> {
  assertMayManage(staff, input.list);
  const id = await createListItemRecord(await toFields(input));
  await recordAudit(staff, {
    action: "list_item.created",
    entityType: ENTITY_TYPE,
    entityId: id,
    metadata: { list: input.list, name: input.name },
  });
  return getItem(id);
}

/**
 * Edits an item, which also activates or deactivates it. Items are never deleted: a deactivated
 * one leaves the forms, and answers that chose it keep its name.
 */
export async function updateListItem(
  staff: StaffContext,
  id: string,
  input: ListItemFormInput,
): Promise<ListItemRecord> {
  const item = await getItem(id);
  assertMayManage(staff, item.list);
  if (input.list !== item.list) {
    throw new AppError("VALIDATION_ERROR", "An item cannot move to another list.");
  }
  const fields = await toFields(input);
  const changed = (
    ["name", "categoryId", "description", "eligibility", "duration", "isActive"] as const
  ).filter((key) => item[key] !== fields[key]);
  if (changed.length === 0) {
    return item;
  }
  if (!(await updateListItemRecord(id, fields, item.categoryId !== fields.categoryId))) {
    throw new AppError("NOT_FOUND", NOT_FOUND);
  }
  await recordAudit(staff, {
    action: "list_item.updated",
    entityType: ENTITY_TYPE,
    entityId: id,
    metadata: { list: item.list, name: fields.name, fields: changed.join(", ") },
  });
  return getItem(id);
}

/** Saves a group's new order. The list must name every item in the group exactly once. */
export async function reorderListItems(staff: StaffContext, input: ListOrderInput): Promise<void> {
  assertMayManage(staff, input.list);
  const current = await listItemIdsInGroup(input.list, input.categoryId);
  const given = new Set(input.ids);
  if (
    given.size !== input.ids.length ||
    given.size !== current.length ||
    current.some((id) => !given.has(id))
  ) {
    throw new AppError(
      "CONFLICT",
      "The items in this list changed. Reload the page and try again.",
    );
  }
  await saveListOrder(input.list, input.categoryId, input.ids);
  await recordAudit(staff, {
    action: "list_item.reordered",
    entityType: ENTITY_TYPE,
    entityId: input.ids[0] ?? "",
    metadata: { list: input.list },
  });
}
