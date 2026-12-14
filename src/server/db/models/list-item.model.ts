import "server-only";
import { Schema } from "mongoose";

import { LIST_KEYS } from "@/lib/constants/enums";
import { defineModel } from "@/server/db/define-model";

/**
 * One item of a list an office manages in the portal (Lists): a course, a course category or a
 * scholarship category. Items are never deleted, only made inactive, so saved answers stay readable.
 */
const listItemSchema = new Schema(
  {
    list: { type: String, enum: LIST_KEYS, required: true },
    name: { type: String, required: true, trim: true },
    /** The item of the list's category list it belongs to (a course's category). */
    categoryId: { type: Schema.Types.ObjectId, ref: "ListItem" },
    description: { type: String, default: "" },
    eligibility: { type: String, default: "" },
    duration: { type: String, default: "" },
    isActive: { type: Boolean, default: true },
    order: { type: Number, default: 0 },
  },
  { timestamps: true, collection: "listItems" },
);

listItemSchema.index({ list: 1, isActive: 1, order: 1 });

export const ListItemModel = defineModel("ListItem", listItemSchema);
