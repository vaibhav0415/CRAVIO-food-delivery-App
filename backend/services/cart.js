/** The cart with the ordered quantities taken out. Anything added later stays. */
export function removeOrdered(cartData = {}, items = []) {
    const ordered = new Map(items.map((item) => [String(item._id), item.quantity]));
    return Object.fromEntries(
        Object.entries(cartData)
            .map(([id, quantity]) => [id, quantity - (ordered.get(id) ?? 0)])
            .filter(([, quantity]) => quantity > 0),
    );
}
