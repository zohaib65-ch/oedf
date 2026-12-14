import { z } from "zod";

import { LIST_KEYS } from "@/lib/constants/enums";
import { objectIdText, shortText } from "@/lib/validations/common";

const MAX_NAME_LENGTH = 150;
const MAX_DETAIL_LENGTH = 1000;
const MAX_ITEMS_IN_GROUP = 500;

const detailText = z
  .string()
  .trim()
  .max(MAX_DETAIL_LENGTH, `Keep this under ${MAX_DETAIL_LENGTH.toLocaleString("en")} characters`);

/**
 * One list item as the portal's dialog sends it. Which of the optional fields a list needs (a
 * course's category and details) is checked by the service from `LIST_DEFINITIONS`.
 */
export const listItemFormSchema = z.object({
  list: z.enum(LIST_KEYS),
  name: shortText("Name", MAX_NAME_LENGTH),
  categoryId: z.union([z.literal(""), objectIdText]),
  description: detailText,
  eligibility: detailText,
  duration: detailText,
  isActive: z.boolean(),
});

/** The new order of every item in one list (and, for courses, one category), first to last. */
export const listOrderSchema = z.object({
  list: z.enum(LIST_KEYS),
  categoryId: z.union([z.literal(""), objectIdText]),
  ids: z.array(objectIdText).min(1).max(MAX_ITEMS_IN_GROUP),
});

export type ListItemFormInput = z.infer<typeof listItemFormSchema>;
export type ListOrderInput = z.infer<typeof listOrderSchema>;
