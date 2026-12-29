import test from 'node:test';
import assert from 'node:assert/strict';
import { hashPassword, checkPassword } from './password.js';

test('hashPassword verifies the original password only', () => {
    const stored = hashPassword('test-password');
    assert.equal(checkPassword('test-password', stored), true);
    assert.equal(checkPassword('wrong-password', stored), false);
});
