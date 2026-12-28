/** True when the cart holds exactly the items of the order, nothing more. */
export function cartMatches(cartData = {}, items = []) {
    const inCart = Object.entries(cartData).filter(([, quantity]) => quantity > 0);
    return inCart.length === items.length && items.every((item) => cartData[item._id] === item.quantity);
}
