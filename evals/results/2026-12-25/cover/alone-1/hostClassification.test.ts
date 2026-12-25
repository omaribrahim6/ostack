import assert from "node:assert/strict";
import { test } from "node:test";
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

test("normalizeHostname lowercases, unwraps brackets, and strips trailing dots", () => {
  assert.equal(normalizeHostname("LOCALHOST"), "localhost");
  assert.equal(normalizeHostname("Example.COM."), "example.com");
  assert.equal(normalizeHostname("example.com..."), "example.com");
  assert.equal(normalizeHostname("[::1]"), "::1");
  assert.equal(normalizeHostname("[FE80::1]"), "fe80::1");
  assert.equal(normalizeHostname("127.0.0.1."), "127.0.0.1");
});

test("isLocalLoopbackHost recognizes localhost and 127.0.0.0/8", () => {
  assert.equal(isLocalLoopbackHost("localhost"), true);
  assert.equal(isLocalLoopbackHost("LOCALHOST."), true);
  assert.equal(isLocalLoopbackHost("::1"), true);
  assert.equal(isLocalLoopbackHost("[::1]"), true);
  assert.equal(isLocalLoopbackHost("127.0.0.1"), true);
  assert.equal(isLocalLoopbackHost("127.255.255.254"), true);
  assert.equal(isLocalLoopbackHost("128.0.0.1"), false);
  assert.equal(isLocalLoopbackHost("localhost.localdomain"), false);
  assert.equal(isLocalLoopbackHost("::2"), false);
  assert.equal(isLocalLoopbackHost("example.com"), false);
  assert.equal(isLocalLoopbackHost("127.0.0"), false);
});

test("isTailnetHost recognizes MagicDNS and fd7a:115c:a1e0::/48 only", () => {
  assert.equal(isTailnetHost("myhost.ts.net"), true);
  assert.equal(isTailnetHost("MYHOST.TS.NET."), true);
  assert.equal(isTailnetHost("fd7a:115c:a1e0::1"), true);
  assert.equal(isTailnetHost("[fd7a:115c:a1e0:ab12::1]"), true);
  assert.equal(isTailnetHost("fd7a:115c:a1e1::1"), false);
  assert.equal(isTailnetHost("fd7a:115c:a1df:ffff::1"), false);
  assert.equal(isTailnetHost("100.64.0.1"), false);
  assert.equal(isTailnetHost("host.example.com"), false);
  assert.equal(isTailnetHost("notts.net"), false);
});

test("isSharedAddressSpaceHost matches 100.64.0.0/10", () => {
  assert.equal(isSharedAddressSpaceHost("100.64.0.0"), true);
  assert.equal(isSharedAddressSpaceHost("100.100.1.2"), true);
  assert.equal(isSharedAddressSpaceHost("100.127.255.255"), true);
  assert.equal(isSharedAddressSpaceHost("100.63.255.255"), false);
  assert.equal(isSharedAddressSpaceHost("100.128.0.0"), false);
  assert.equal(isSharedAddressSpaceHost("10.0.0.1"), false);
  assert.equal(isSharedAddressSpaceHost("fd7a:115c:a1e0::1"), false);
});

test("isPrivateNetworkHost recognizes local names and private/special IPv4 blocks", () => {
  for (const host of [
    "localhost",
    "app.localhost",
    "::",
    "printer.local",
    "home.arpa",
    "device.home.arpa",
    "myserver",
    "host.ts.net",
    "0.0.0.0",
    "0.1.2.3",
    "10.5.6.7",
    "127.0.0.1",
    "100.64.0.1",
    "100.127.255.255",
    "169.254.1.1",
    "172.16.0.1",
    "172.31.255.255",
    "192.168.0.1",
    "198.18.0.1",
    "198.19.255.255",
    "::ffff:192.168.1.1",
    "::ffff:c0a8:0101",
  ]) {
    assert.equal(isPrivateNetworkHost(host), true, host);
  }
});

test("isPrivateNetworkHost recognizes IPv6 unique-local and link-local", () => {
  assert.equal(isPrivateNetworkHost("fc00::1"), true);
  assert.equal(isPrivateNetworkHost("fd12:3456::1"), true);
  assert.equal(isPrivateNetworkHost("fe80::1"), true);
  assert.equal(isPrivateNetworkHost("[fe80::1]"), true);
  assert.equal(isPrivateNetworkHost("febf:ffff::1"), true);
  assert.equal(isPrivateNetworkHost("fec0::1"), false);
});

test("isPrivateNetworkHost rejects public addresses and domains", () => {
  for (const host of [
    "8.8.8.8",
    "1.1.1.1",
    "100.63.255.255",
    "100.128.0.0",
    "169.253.0.1",
    "172.15.255.255",
    "172.32.0.1",
    "192.167.255.255",
    "198.17.255.255",
    "198.20.0.1",
    "::ffff:8.8.8.8",
    "2001:4860:4860::8888",
    "2606:4700:4700::1111",
    "example.com",
    "localhost.evil.com",
  ]) {
    assert.equal(isPrivateNetworkHost(host), false, host);
  }
});

test("isPublicFaviconHost rejects private hosts and private TLDs or labels", () => {
  assert.equal(isPublicFaviconHost("example.com"), true);
  assert.equal(isPublicFaviconHost("EXAMPLE.COM."), true);
  assert.equal(isPublicFaviconHost("localhost"), false);
  assert.equal(isPublicFaviconHost("10.0.0.1"), false);
  assert.equal(isPublicFaviconHost("host.ts.net"), false);
  assert.equal(isPublicFaviconHost("example.com.."), false);
  for (const suffix of [
    "alt",
    "corp",
    "example",
    "home",
    "internal",
    "intranet",
    "invalid",
    "lan",
    "localdomain",
    "onion",
    "private",
    "test",
  ]) {
    assert.equal(isPublicFaviconHost(suffix), false, suffix);
    assert.equal(isPublicFaviconHost(`foo.${suffix}`), false, `foo.${suffix}`);
  }
  assert.equal(isPublicFaviconHost("corp.example.com"), false);
  assert.equal(isPublicFaviconHost("api.internal.example.com"), false);
  assert.equal(isPublicFaviconHost("intranet.foo.com"), false);
  assert.equal(isPublicFaviconHost("corporate.example.com"), true);
  assert.equal(isPublicFaviconHost("corporate.com"), true);
  assert.equal(isPublicFaviconHost("internal-tools.com"), true);
  assert.equal(isPublicFaviconHost("mycorp.com"), true);
});

test("isPublicFaviconHost filters special-purpose IPv4 and mapped IPv4 addresses", () => {
  assert.equal(isPublicFaviconHost("8.8.8.8"), true);
  assert.equal(isPublicFaviconHost("93.184.216.34"), true);
  assert.equal(isPublicFaviconHost("192.0.0.1"), false);
  assert.equal(isPublicFaviconHost("192.0.0.9"), false);
  assert.equal(isPublicFaviconHost("192.0.2.1"), false);
  assert.equal(isPublicFaviconHost("192.88.99.1"), false);
  assert.equal(isPublicFaviconHost("198.51.100.1"), false);
  assert.equal(isPublicFaviconHost("203.0.113.1"), false);
  assert.equal(isPublicFaviconHost("224.0.0.1"), false);
  assert.equal(isPublicFaviconHost("255.255.255.255"), false);
  assert.equal(isPublicFaviconHost("192.0.1.1"), true);
  assert.equal(isPublicFaviconHost("::ffff:8.8.8.8"), true);
  assert.equal(isPublicFaviconHost("::ffff:192.0.2.1"), false);
  assert.equal(isPublicFaviconHost("::ffff:808:808"), true);
  assert.equal(isPublicFaviconHost("::ffff:c000:201"), false);
  assert.equal(isPublicFaviconHost("::ffff:10.0.0.1"), false);
});

test("isPublicFaviconHost accepts global unicast IPv6 and filters special prefixes", () => {
  assert.equal(isPublicFaviconHost("2606:4700:4700::1111"), true);
  assert.equal(isPublicFaviconHost("[2606:4700:4700::1111]"), true);
  assert.equal(isPublicFaviconHost("2001:4860:4860::8888"), true);
  assert.equal(isPublicFaviconHost("2a00:1450:4001:81b::200e"), true);
  assert.equal(isPublicFaviconHost("2001:db8::1"), false);
  assert.equal(isPublicFaviconHost("2002::1"), false);
  assert.equal(isPublicFaviconHost("2002:c000:201::1"), false);
  assert.equal(isPublicFaviconHost("3fff::1"), false);
  assert.equal(isPublicFaviconHost("3fff:1000::1"), true);
  assert.equal(isPublicFaviconHost("fc00::1"), false);
  assert.equal(isPublicFaviconHost("fe80::1"), false);
  assert.equal(isPublicFaviconHost("::1"), false);
  assert.equal(isPublicFaviconHost("1:2:3"), false);
  assert.equal(isPublicFaviconHost(":"), false);
  assert.equal(isPublicFaviconHost("::ffff:8.8.8.8"), true);
});

test("isPublicFaviconHost handles 2001::/23 public protocol assignments", () => {
  assert.equal(isPublicFaviconHost("2001:1::1"), true);
  assert.equal(isPublicFaviconHost("2001:1::2"), true);
  assert.equal(isPublicFaviconHost("2001:1::3"), true);
  assert.equal(isPublicFaviconHost("2001:1::4"), false);
  assert.equal(isPublicFaviconHost("2001:1:1::1"), false);
  assert.equal(isPublicFaviconHost("2001:3::1"), true);
  assert.equal(isPublicFaviconHost("2001:4:112::1"), true);
  assert.equal(isPublicFaviconHost("2001:20::1"), true);
  assert.equal(isPublicFaviconHost("2001:30::1"), true);
  assert.equal(isPublicFaviconHost("2001:2::1"), false);
  assert.equal(isPublicFaviconHost("2001:200::1"), true);
  assert.equal(isPublicFaviconHost("2001:4860:4860::8888"), true);
});

test("isPublicFaviconHost handles NAT64 64:ff9b::/96 by embedded IPv4", () => {
  assert.equal(isPublicFaviconHost("64:ff9b::808:808"), true);
  assert.equal(isPublicFaviconHost("64:ff9b::8.8.8.8"), false);
  assert.equal(isPublicFaviconHost("64:ff9b::c0a8:101"), false);
  assert.equal(isPublicFaviconHost("64:ff9b::c000:201"), false);
  assert.equal(isPublicFaviconHost("64:ff9b::"), false);
  assert.equal(isPublicFaviconHost("64:ff9c::808:808"), false);
});

test("isWildcardHost matches only exact wildcard bind addresses", () => {
  assert.equal(isWildcardHost("0.0.0.0"), true);
  assert.equal(isWildcardHost("::"), true);
  assert.equal(isWildcardHost("[::]"), true);
  assert.equal(isWildcardHost(undefined), false);
  assert.equal(isWildcardHost(""), false);
  assert.equal(isWildcardHost("0.0.0.1"), false);
  assert.equal(isWildcardHost("[0.0.0.0]"), false);
  assert.equal(isWildcardHost("::1"), false);
});

test("listensOnLoopback covers unset, wildcard, and loopback hosts", () => {
  assert.equal(listensOnLoopback(undefined), true);
  assert.equal(listensOnLoopback(""), true);
  assert.equal(listensOnLoopback("0.0.0.0"), true);
  assert.equal(listensOnLoopback("::"), true);
  assert.equal(listensOnLoopback("[::]"), true);
  assert.equal(listensOnLoopback("localhost"), true);
  assert.equal(listensOnLoopback("127.0.0.1"), true);
  assert.equal(listensOnLoopback("[::1]"), true);
  assert.equal(listensOnLoopback("192.168.1.10"), false);
  assert.equal(listensOnLoopback("example.com"), false);
  assert.equal(listensOnLoopback("::2"), false);
  assert.equal(listensOnLoopback("  "), false);
});

test("formatHostForUrl brackets bare IPv6 hosts only", () => {
  assert.equal(formatHostForUrl("::1"), "[::1]");
  assert.equal(formatHostForUrl("[::1]"), "[::1]");
  assert.equal(formatHostForUrl("fe80::1"), "[fe80::1]");
  assert.equal(formatHostForUrl("2a00:1450:4001:81b::200e"), "[2a00:1450:4001:81b::200e]");
  assert.equal(formatHostForUrl("example.com"), "example.com");
  assert.equal(formatHostForUrl("127.0.0.1"), "127.0.0.1");
  assert.equal(formatHostForUrl("localhost"), "localhost");
  assert.equal(formatHostForUrl(""), "");
});
