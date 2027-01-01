/** Return the index of the last item that matches, or -1. */
export function findLastIndex<Item>(
  items: readonly Item[], isMatch: (item: Item) => boolean): number {
  for (let index = items.length - 1; index >= 0; --index) {
    if (isMatch(items[index])) {
      return index;
    }
  }
  return -1;
}
