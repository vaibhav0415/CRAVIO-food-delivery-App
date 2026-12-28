import { DELIVERY_FEE } from '../config/env.js';

const MAX_QUANTITY = 50;

/** Build order lines from database prices. Only ids and quantities are taken from the browser. */
export function priceOrder(requested, foods) {
    if (!Array.isArray(requested) || requested.length === 0) throw new Error("Your cart is empty");

    const byId = new Map(foods.map((food) => [String(food._id), food]));
    const items = requested.map(({ _id, quantity } = {}) => {
        const food = byId.get(String(_id));
        if (!food) throw new Error("An item in your cart is no longer available");
        if (!Number.isInteger(quantity) || quantity < 1 || quantity > MAX_QUANTITY) {
            throw new Error(`Quantity must be between 1 and ${MAX_QUANTITY}`);
        }
        return { _id: String(food._id), name: food.name, price: food.price, image: food.image, quantity };
    });

    const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
    return { items, amount: subtotal + DELIVERY_FEE };
}
