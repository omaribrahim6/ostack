import test from "node:test";
import assert from "node:assert/strict";
import {
  formatHostForUrl,
  isLocalLoopbackHost,
  isPrivateNetworkHost,
  isPublicFaviconHost,
  isSharedAddressSpaceHost,
  isTailnetHost,
  isWildcardHost,
  listensOnLoopback,
  normalizeHostname,
} from "./hostClassification.ts";

test("normalizeHostname lowercases, strips brackets, and strips trailing dots", () => {
  assert.equal(normalizeHostname("Example.COM"), "example.com");
  assert.equal(normalizeHostname("EXAMPLE.COM."), "example.com");
  assert.equal(normalizeHostname("example.com..."), "example.com");
  assert.equal(normalizeHostname("[2001:DB8::1]"), "2001:db8::1");
  assert.equal(normalizeHostname("[::1]"), "::1");
  assert.equal(normalizeHostname("localhost."), "localhost");
  assert.equal(normalizeHostname(""), "");
});

test("isLocalLoopbackHost recognizes localhost, IPv6 loopback, and 127/8", () => {
  for (const host of [
    "localhost",
    "LOCALHOST",
    "localhost.",
    "::1",
    "[::1]",
    "::1.",
    "127.0.0.1",
    "127.0.0.0",
    "127.1.2.3",
    "127.255.255.255",
  ]) {
    assert.equal(isLocalLoopbackHost(host), true, host);
  }
});

test("isLocalLoopbackHost rejects other hosts and malformed loopback-looking input", () => {
  for (const host of [
    "",
    "example.com",
    "sub.localhost",
    "8.8.8.8",
    "126.255.255.255",
    "128.0.0.1",
    "0.0.0.0",
    "::2",
    "127.0.0.256",
    "127.0.0.a",
    "127.0.0",
    "127.0.0.1.2",
  ]) {
    assert.equal(isLocalLoopbackHost(host), false, host);
  }
});

test("isTailnetHost recognizes MagicDNS names and the Tailscale IPv6 prefix", () => {
  for (const host of [
    "host.ts.net",
    "HOST.TS.NET",
    "host.ts.net.",
    "a.b.ts.net",
    "fd7a:115c:a1e0::1",
    "[fd7a:115c:a1e0::1]",
    "FD7A:115C:A1E0::1",
    "fd7a:115c:a1e0:8000::1",
    "fd7a:115c:a1e0::",
    "fd7a:115c:a1e0:0:0:0:0:1",
  ]) {
    assert.equal(isTailnetHost(host), true, host);
  }
});

test("isTailnetHost rejects shared address space, other prefixes, and bad input", () => {
  for (const host of [
    "",
    "example.com",
    "host.ts.net.example.com",
    "notts.net",
    "100.64.0.1",
    "fd7a:115c:a1df:ffff::1",
    "fd7a:115c:a1e0::1::2",
    "fd7a:115c:a1e0::zzzz",
    "fd7a:115c:a1e0:0:0:0:0:1:2",
    "fd7a:115c:a1e0:0:0:0:0",
  ]) {
    assert.equal(isTailnetHost(host), false, host);
  }
});

test("isSharedAddressSpaceHost recognizes 100.64.0.0/10 boundaries", () => {
  for (const host of [
    "100.64.0.0",
    "100.64.0.1",
    "100.64.255.255",
    "100.65.0.0",
    "100.127.255.255",
    "100.64.0.1.",
  ]) {
    assert.equal(isSharedAddressSpaceHost(host), true, host);
  }
});

test("isSharedAddressSpaceHost rejects outside ranges and malformed IPv4", () => {
  for (const host of [
    "",
    "100.63.255.255",
    "100.128.0.0",
    "99.64.0.1",
    "101.64.0.1",
    "1.2.3.4",
    "8.8.8.8",
    "100.1.0.1",
    "1.64.0.0",
    "100.64.0",
    "100.64.0.0.0",
    "100.64.300.1",
    "100.64.0.256",
    "100.641e-1.0.1",
    "a.b.c.d",
    "localhost",
  ]) {
    assert.equal(isSharedAddressSpaceHost(host), false, host);
  }
});

test("isPrivateNetworkHost recognizes private IPv4 ranges and their boundaries", () => {
  for (const host of [
    "0.0.0.0",
    "0.1.2.3",
    "10.0.0.0",
    "10.255.255.255",
    "127.0.0.1",
    "127.255.255.255",
    "100.64.0.0",
    "100.127.255.255",
    "172.16.0.0",
    "172.31.255.255",
    "192.168.0.0",
    "192.168.255.255",
    "169.254.0.0",
    "169.254.255.255",
    "198.18.0.0",
    "198.19.255.255",
  ]) {
    assert.equal(isPrivateNetworkHost(host), true, host);
  }
});

test("isPrivateNetworkHost rejects public IPv4 and addresses just outside private ranges", () => {
  for (const host of [
    "8.8.8.8",
    "1.0.0.0",
    "9.255.255.255",
    "11.0.0.0",
    "126.255.255.255",
    "128.0.0.0",
    "100.63.255.255",
    "100.128.0.0",
    "172.0.0.1",
    "172.15.255.255",
    "172.32.0.0",
    "172.33.0.1",
    "192.0.1.1",
    "192.167.255.255",
    "192.169.0.0",
    "169.253.255.255",
    "169.255.0.0",
    "198.17.255.255",
    "198.20.0.0",
    "198.51.100.1",
    "203.0.113.1",
    "224.0.0.1",
  ]) {
    assert.equal(isPrivateNetworkHost(host), false, host);
  }
});

test("isPrivateNetworkHost recognizes private IPv6, mapped IPv4, and local names", () => {
  for (const host of [
    "::",
    "::1",
    "localhost",
    "LOCALHOST.",
    "[::1]",
    "foo.localhost",
    "foo.local",
    "foo.local.",
    "home.arpa",
    "sub.home.arpa",
    "printer",
    "",
    "foo.ts.net",
    "fc00::1",
    "fd00:1234::1",
    "fdff:ffff::1",
    "fe80::1",
    "fe9f:ffff::1",
    "febf:ffff::1",
    "::ffff:192.168.1.1",
    "::ffff:100.64.0.1",
    "::ffff:c0a8:0101",
    "::ffff:1:2",
    "::ffff:0:0",
  ]) {
    assert.equal(isPrivateNetworkHost(host), true, host);
  }
});

test("isPrivateNetworkHost rejects public names, public IPv6, and bad input", () => {
  for (const host of [
    "example.com",
    "localhost.com",
    "foo.localhosting",
    "foo.localdomain",
    "home.arpa.com",
    "foo.ts.net.example",
    "foo:bar",
    "fc00.com",
    "abcdefg192.168.1.1",
    "fc00g::1",
    "1fc00::1",
    "2606:4700::1",
    "2001:db8::1",
    "fbff::1",
    "fe00::1",
    "fe7f::1",
    "fec0::1",
    "ff00::1",
    "f::1",
    "::ffff:8.8.8.8",
    "::ffff:808:808",
    "::ffff:00001:2",
    "::ffff:1:2:3",
    "::ffff:1",
    "::ffff:zzzz:1",
  ]) {
    assert.equal(isPrivateNetworkHost(host), false, host);
  }
});

test("isPublicFaviconHost accepts public domains, public IPv4, and public IPv6", () => {
  for (const host of [
    "example.com",
    "example.com.",
    "foo.bar.co.uk",
    "foo.notalt.com",
    "corporate.com",
    "myinternal.com",
    "8.8.8.8",
    "1.1.1.1",
    "223.255.255.255",
    "8.0.0.1",
    "8.0.2.1",
    "192.0.1.1",
    "192.5.2.1",
    "192.0.3.1",
    "192.5.0.1",
    "8.88.99.1",
    "192.5.99.1",
    "192.88.100.1",
    "192.88.98.1",
    "8.51.100.1",
    "198.5.100.1",
    "198.51.101.1",
    "198.51.99.1",
    "8.0.113.1",
    "203.5.113.1",
    "203.0.112.1",
    "203.0.114.1",
    "::ffff:8.8.8.8",
    "::ffff:0808:0808",
    "::ffff:c000:0101",
    "2606:4700:4700::1111",
    "2001:4860:4860::8888",
    "2001:1::1",
    "2001:1::2",
    "2001:1::3",
    "2001:3::1",
    "2001:3:8000::1",
    "2001:4:112::1",
    "2001:4:112:8000::1",
    "2001:20::1",
    "2001:28::1",
    "2001:2f::1",
    "2001:30::1",
    "2001:38::1",
    "2001:3f::1",
    "2001:0db9::1",
    "2001:0200::1",
    "2001:4860:4860:0:0:0:0::",
    "2001:4860:4860:0:0:0:0:1",
    "2003::1",
    "3fff:1000::1",
    "3ffe::1",
    "64:ff9b::808:808",
    "64:ff9b::8000:1",
    "64:ff9b::643f:4064",
    "64:ff9b::c000:0100",
  ]) {
    assert.equal(isPublicFaviconHost(host), true, host);
  }
});

test("isPublicFaviconHost rejects private, internal, and private-TLD hosts", () => {
  for (const host of [
    "",
    "localhost",
    "foo.local",
    "printer",
    "foo.ts.net",
    "10.0.0.1",
    "192.168.1.1",
    "::1",
    "fc00::1",
    "fe80::1",
    "corp.com",
    "internal.org",
    "intranet.net",
    "example.com..",
    "corp.example.com",
  ]) {
    assert.equal(isPublicFaviconHost(host), false, host);
  }
});

test("isPublicFaviconHost rejects every private favicon suffix", () => {
  for (const suffix of [
    ".alt",
    ".corp",
    ".example",
    ".home",
    ".internal",
    ".intranet",
    ".invalid",
    ".lan",
    ".localdomain",
    ".onion",
    ".private",
    ".test",
  ]) {
    assert.equal(isPublicFaviconHost(`host${suffix}`), false, suffix);
    assert.equal(isPublicFaviconHost(suffix.slice(1)), false, suffix);
  }
});

test("isPublicFaviconHost rejects special-purpose IPv4 ranges", () => {
  for (const host of [
    "0.0.0.0",
    "224.0.0.1",
    "239.255.255.255",
    "240.0.0.1",
    "255.255.255.255",
    "192.0.0.1",
    "192.0.0.9",
    "192.0.0.10",
    "192.0.0.255",
    "192.0.2.1",
    "192.88.99.1",
    "198.51.100.1",
    "203.0.113.1",
    "100.64.0.1",
    "198.18.0.1",
    "::ffff:192.168.1.1",
    "::ffff:192.0.2.1",
    "::ffff:10.0.0.1",
    "::ffff:c000:02ff",
  ]) {
    assert.equal(isPublicFaviconHost(host), false, host);
  }
});

test("isPublicFaviconHost rejects non-public IPv6 ranges", () => {
  for (const host of [
    "2001:0000::1",
    "2001:2::1",
    "2001:40::1",
    "2001:50::1",
    "2001:0100::1",
    "2001:1::4",
    "2001:1:0:1:0:0:0:1",
    "2001:1:1:0:0:0:0:1",
    "2001:0db8::1",
    "2001:0db8:ffff::1",
    "2001:0db8:8000::1",
    "2002::1",
    "2002:8000::1",
    "3fff::1",
    "3fff:0fff::1",
    "4000::1",
    "64:ff9b::e000:1",
    "64:ff9b::7f00:1",
    "64:ff9b::a00:1",
    "64:ff9b::c000:0200",
    "64:ff9b:1::808:808",
    "64:ff9b:0:1:0:0:808:808",
    "64:ff9b:0:0:1:0:808:808",
    "64:ff9b:0:0:0:1:808:808",
  ]) {
    assert.equal(isPublicFaviconHost(host), false, host);
  }
});

test("isPublicFaviconHost rejects malformed IPv6 literals", () => {
  for (const host of [
    "2001:db8:::1",
    "::gggg",
    "1::2::3",
    "12345::1",
    "2001:db8::1%eth0",
    "2001:4860:4860:0:0:0:1",
    "2001:4860:4860:0:0:0:0::1",
    "::ffff:00001:2",
  ]) {
    assert.equal(isPublicFaviconHost(host), false, host);
  }
});

test("isWildcardHost recognizes only wildcard addresses", () => {
  for (const host of ["0.0.0.0", "::", "[::]"]) {
    assert.equal(isWildcardHost(host), true, host);
  }
  for (const host of [undefined, "", "0.0.0.1", "localhost", "127.0.0.1", "::1", "[::1]"]) {
    assert.equal(isWildcardHost(host), false, String(host));
  }
});

test("listensOnLoopback treats unset, empty, wildcard, and loopback hosts as loopback", () => {
  for (const host of [undefined, "", "0.0.0.0", "::", "[::]", "localhost", "::1", "127.0.0.1"]) {
    assert.equal(listensOnLoopback(host), true, String(host));
  }
});

test("listensOnLoopback rejects non-loopback bind addresses", () => {
  for (const host of ["example.com", "10.0.0.1", "192.168.1.1", "0.0.0.1", "::2"]) {
    assert.equal(listensOnLoopback(host), false, host);
  }
});

test("formatHostForUrl brackets unbracketed IPv6 and leaves other hosts unchanged", () => {
  assert.equal(formatHostForUrl("example.com"), "example.com");
  assert.equal(formatHostForUrl("127.0.0.1"), "127.0.0.1");
  assert.equal(formatHostForUrl("0.0.0.0"), "0.0.0.0");
  assert.equal(formatHostForUrl(""), "");
  assert.equal(formatHostForUrl("::1"), "[::1]");
  assert.equal(formatHostForUrl("2001:db8::1"), "[2001:db8::1]");
  assert.equal(formatHostForUrl("[::1]"), "[::1]");
  assert.equal(formatHostForUrl("[2001:db8::1]"), "[2001:db8::1]");
});
