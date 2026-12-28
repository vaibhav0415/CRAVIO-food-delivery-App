import test from 'node:test';
import assert from 'node:assert/strict';
import { removeOrdered } from '../services/cart.js';

test('takes out only the ordered quantities', () => {
    const cart = { a: 3, b: 1, deletedDish: 1, empty: 0 };

    assert.deepEqual(removeOrdered(cart, [{ _id: 'a', quantity: 2 }]), { a: 1, b: 1, deletedDish: 1 });
    assert.deepEqual(removeOrdered({ a: 1 }, [{ _id: 'a', quantity: 2 }]), {});
});
