import { describe, expect, it } from 'vitest';
import { pickNudge, type NudgeContext } from './nudge';

const base: NudgeContext = { mobile: false, install: 'none', closed: { install: false, extension: false }, touring: false };

describe('pickNudge', () => {
  it('suggests the extension on a desktop without it', () => {
    expect(pickNudge(base)).toBe('extension');
  });

  it('stays quiet once the nudge was closed', () => {
    expect(pickNudge({ ...base, closed: { install: false, extension: true } })).toBeNull();
  });

  it('suggests the home screen on phones that can install', () => {
    expect(pickNudge({ ...base, mobile: true, install: 'prompt' })).toBe('install');
    expect(pickNudge({ ...base, mobile: true, install: 'ios' })).toBe('install');
  });

  it('never suggests the extension on a phone', () => {
    expect(pickNudge({ ...base, mobile: true, install: 'none' })).toBeNull();
  });

  it('stays quiet when Petto is already installed or the nudge was closed', () => {
    expect(pickNudge({ ...base, mobile: true, install: 'installed' })).toBeNull();
    expect(pickNudge({ ...base, mobile: true, install: 'prompt', closed: { install: true, extension: false } })).toBeNull();
  });

  it('never shows over the walkthrough', () => {
    expect(pickNudge({ ...base, touring: true })).toBeNull();
  });
});
