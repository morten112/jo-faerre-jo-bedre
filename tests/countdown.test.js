import test from 'node:test';
import assert from 'node:assert/strict';
import { countdownValue } from '../src/countdown.js';

test('countdown starts at the maximum and completes at the exact result', () => {
  for (const target of [0, 1, 42, 94, 99, 100]) {
    assert.equal(countdownValue(100, target, 0), 100);
    assert.equal(countdownValue(100, target, 1), target);
    assert.equal(countdownValue(100, target, -0.2), 100);
    assert.equal(countdownValue(100, target, 1.2), target);
  }
  assert.equal(countdownValue(0, 0, 0.5), 0);
});

test('every result counts downward in bounded whole points and stays at its target', () => {
  for (let target = 0; target <= 100; target++) {
    let previous = 100;
    for (let step = 0; step <= 1000; step++) {
      const progress = step / 1000;
      const value = countdownValue(100, target, progress);
      assert.ok(Number.isInteger(value));
      assert.ok(value >= target && value <= previous);
      previous = value;
    }
    assert.equal(previous, target);
  }
});

test('all answers share the same trajectory until their own result is reached', () => {
  for (let step = 0; step <= 1000; step++) {
    const progress = step / 1000;
    const descentToZero = countdownValue(100, 0, progress);
    for (const target of [10, 42, 80, 90, 99]) {
      const value = countdownValue(100, target, progress);
      if (descentToZero > target) assert.equal(value, descentToZero);
      else assert.equal(value, target);
    }
  }
});

function completionTime(target, duration = 8) {
  for (let step = 0; step <= 10000; step++) {
    const progress = step / 10000;
    if (countdownValue(100, target, progress) === target) return progress * duration;
  }
  assert.fail(`The countdown never reached ${target}`);
}

test('high-point answers finish much sooner than low-point answers', () => {
  const high = completionTime(90);
  const low = completionTime(10);
  assert.ok(high >= 0.5 && high <= 0.7, `90 points took ${high}s`);
  assert.ok(low >= 6.2 && low <= 6.8, `10 points took ${low}s`);
  assert.ok(high < low / 5);
  assert.equal(completionTime(0), 8);
  assert.equal(completionTime(100), 0);
});

test('equal ten-point drops take progressively longer near zero', () => {
  const firstTen = completionTime(90);
  const penultimateTen = completionTime(10) - completionTime(20);
  const finalTen = completionTime(0) - completionTime(10);
  assert.ok(penultimateTen > firstTen);
  assert.ok(finalTen > penultimateTen);
});

test('zero is revealed only at the end and a maximum-point answer is immediate', () => {
  assert.equal(countdownValue(100, 0, 1 - Number.EPSILON), 1);
  assert.equal(countdownValue(100, 0, 1), 0);
  for (const progress of [0, 0.25, 0.75, 1]) {
    assert.equal(countdownValue(100, 100, progress), 100);
  }
});
