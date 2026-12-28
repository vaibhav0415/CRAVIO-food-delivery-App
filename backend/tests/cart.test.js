import test from 'node:test';
import assert from 'node:assert/strict';
import { cartMatches } from '../services/cart.js';

const items = [{ _id: 'a', quantity: 2 }];

test('matches a cart that still holds exactly the order', () => {
    assert.equal(cartMatches({ a: 2, b: 0 }, items), true);
});

test('does not match a cart that changed after the order', () => {
    assert.equal(cartMatches({ a: 2, b: 1 }, items), false);
    assert.equal(cartMatches({ a: 3 }, items), false);
    assert.equal(cartMatches({}, items), false);
});
