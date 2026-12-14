import "server-only";
import mongoose from "mongoose";

import type { ListKey } from "@/lib/constants/lists";
import { connectDb } from "@/server/db/connection";
import { ListItemModel } from "@/server/db/models/list-item.model";

export interface ListItemRecord {
  id: string;
  list: ListKey;
  name: string;
  /** The category item's id, or "" when the list has no categories. */
  categoryId: string;
  description: string;
  eligibility: string;
  duration: string;
  isActive: boolean;
  order: number;
}

function toRecord(item: {
  _id: mongoose.Types.ObjectId;
  list: ListKey;
  name: string;
  categoryId?: mongoose.Types.ObjectId | null;
  description: string;
  eligibility: string;
  duration: string;
  isActive: boolean;
  order: number;
}): ListItemRecord {
  return {
    id: item._id.toString(),
    list: item.list,
    name: item.name,
    categoryId: item.categoryId ? item.categoryId.toString() : "",
    description: item.description,
    eligibility: item.eligibility,
    duration: item.duration,
    isActive: item.isActive,
    order: item.order,
  };
}

/** Every item of these lists, active or not, in their set order. */
export async function listItems(lists: readonly ListKey[]): Promise<ListItemRecord[]> {
  await connectDb();
  const items = await ListItemModel.find({ list: mongoose.trusted({ $in: lists }) })
    .sort({ list: 1, order: 1, _id: 1 })
    .lean();
  return items.map(toRecord);
}

/** Only the active items of these lists, in their set order: what forms offer. */
export async function listActiveItems(lists: readonly ListKey[]): Promise<ListItemRecord[]> {
  await connectDb();
  const items = await ListItemModel.find({ list: mongoose.trusted({ $in: lists }), isActive: true })
    .sort({ list: 1, order: 1, _id: 1 })
    .lean();
  return items.map(toRecord);
}

export async function findListItem(id: string): Promise<ListItemRecord | null> {
  await connectDb();
  const item = await ListItemModel.findById(id).lean();
  return item ? toRecord(item) : null;
}

/** The position after the last item of a list (and category). */
async function nextOrder(list: ListKey, categoryId: string): Promise<number> {
  const last = await ListItemModel.findOne(groupFilter(list, categoryId), { order: 1 })
    .sort({ order: -1 })
    .lean();
  return last ? last.order + 1 : 0;
}

/** One group of items ordered together: a list, or one category of it. */
function groupFilter(list: ListKey, categoryId: string): Record<string, unknown> {
  return categoryId
    ? { list, categoryId: new mongoose.Types.ObjectId(categoryId) }
    : { list, categoryId: mongoose.trusted({ $exists: false }) };
}

export interface ListItemFields {
  list: ListKey;
  name: string;
  categoryId: string;
  description: string;
  eligibility: string;
  duration: string;
  isActive: boolean;
}

function toDocument(fields: ListItemFields) {
  const { categoryId, ...rest } = fields;
  return {
    ...rest,
    ...(categoryId ? { categoryId: new mongoose.Types.ObjectId(categoryId) } : {}),
  };
}

/** Saves a new item at the end of its group and returns its ID. */
export async function createListItem(fields: ListItemFields): Promise<string> {
  await connectDb();
  const [created] = await ListItemModel.insertMany([
    { ...toDocument(fields), order: await nextOrder(fields.list, fields.categoryId) },
  ]);
  if (!created) {
    throw new Error("The list item was not created.");
  }
  return created._id.toString();
}

/** Saves the fields; an item moved to another category goes to its end. Returns false when gone. */
export async function updateListItem(
  id: string,
  fields: ListItemFields,
  movesCategory: boolean,
): Promise<boolean> {
  await connectDb();
  const order = movesCategory ? await nextOrder(fields.list, fields.categoryId) : undefined;
  const result = await ListItemModel.updateOne(
    { _id: id },
    {
      $set: { ...toDocument(fields), ...(order === undefined ? {} : { order }) },
      ...(fields.categoryId ? {} : { $unset: { categoryId: 1 } }),
    },
  );
  return result.matchedCount === 1;
}

/** The IDs of every item in one group. */
export async function listItemIdsInGroup(list: ListKey, categoryId: string): Promise<string[]> {
  await connectDb();
  const items = await ListItemModel.find(groupFilter(list, categoryId), { _id: 1 }).lean();
  return items.map((item) => item._id.toString());
}

/** Numbers one group's items in the given order. */
export async function saveListOrder(
  list: ListKey,
  categoryId: string,
  ids: readonly string[],
): Promise<void> {
  await connectDb();
  await ListItemModel.bulkWrite(
    ids.map((id, order) => ({
      updateOne: {
        filter: { _id: id, ...groupFilter(list, categoryId) },
        update: { $set: { order } },
      },
    })),
  );
}

/** Adds the given names to a list that has no items yet. Returns how many were added. */
export async function seedListItems(list: ListKey, names: readonly string[]): Promise<number> {
  await connectDb();
  if ((await ListItemModel.countDocuments({ list })) > 0) {
    return 0;
  }
  await ListItemModel.insertMany(names.map((name, order) => ({ list, name, order })));
  return names.length;
}
