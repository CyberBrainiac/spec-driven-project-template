import { isPrivateAddress } from './address-check.js';

// Unit tests of change 261207-1140. Part of the scenario
// "Fetch to a private address is refused" of
// openspec/changes/261207-1140-back-outbound-requests/specs/outbound-requests/spec.md.

describe('No private address', () => {
  it.each([
    '0.0.0.0',
    '10.0.0.1',
    '100.64.0.1',
    '127.0.0.1',
    '169.254.169.254',
    '172.16.0.1',
    '172.31.255.255',
    '192.168.1.1',
    '224.0.0.1',
    '240.0.0.1',
    '255.255.255.255',
    '::',
    '::1',
    'fc00::1',
    'fd12:3456::1',
    'fe80::1',
    'ff02::1',
    '::ffff:10.0.0.1',
    '::ffff:127.0.0.1',
  ])('Fetch to a private address is refused (SEC-08.2): %s', (ip) => {
    expect(isPrivateAddress(ip)).toBe(true);
  });

  it.each(['93.184.216.34', '2606:2800:220:1::', '172.32.0.1', '8.8.8.8'])(
    'Public address is accepted (SEC-08.2): %s',
    (ip) => {
      expect(isPrivateAddress(ip)).toBe(false);
    },
  );

  it('Fetch to a private address is refused (SEC-08.2): not an IP address', () => {
    expect(isPrivateAddress('not-an-ip')).toBe(true);
  });
});
