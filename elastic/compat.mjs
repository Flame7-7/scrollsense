// Generated with prepare.cjs for the pinned revision. See README.
const patch = {
  start: 2367,
  old: 293,
  offset: 16,
  newSize: [255, 161, 11],
  payload:
    "Ck4KH21vZGVsX2VtYmVkX3Rva2Vuc193ZWlnaHRfcXVhbnQKCWlucHV0X2lkcxIHcXBhY2tlZBoPZWxhc3RpY19xcGFja2VkIgZHYXRoZXIKMgoHcXBhY2tlZBIGcWZsb2F0Gg5lbGFzdGljX3FmbG9hdCIEQ2FzdCoJCgJ0bxgBoAECCiwKBnFmbG9hdAoHc2l4dGVlbhIFcWZyYWMaDWVsYXN0aWNfcWZyYWMiA0RpdgogCgVxZnJhYxIDcWhpGgtlbGFzdGljX3FoaSIFRmxvb3IKKwoDcWhpCgdzaXh0ZWVuEgZxc2hpZnQaDmVsYXN0aWNfcXNoaWZ0IgNNdWwKJwoGcWZsb2F0CgZxc2hpZnQSA3FsbxoLZWxhc3RpY19xbG8iA1N1YgomCgNxbG8KBGF4aXMSAnFsGgplbGFzdGljX3FsIglVbnNxdWVlemUKJgoDcWhpCgRheGlzEgJxaBoKZWxhc3RpY19xaCIJVW5zcXVlZXplCj4KAnFsCgJxaBIGcXBhaXJzGg5lbGFzdGljX3FwYWlycyIGQ29uY2F0KhQKBGF4aXMY////////////AaABAgo1CgZxcGFpcnMKBHFkaW0SCXF1bnBhY2tlZBoRZWxhc3RpY19xdW5wYWNrZWQiB1Jlc2hhcGUKSwocbW9kZWxfZW1iZWRfdG9rZW5zX3dlaWdodF96cAoJaW5wdXRfaWRzEgd6cGFja2VkGg9lbGFzdGljX3pwYWNrZWQiBkdhdGhlcgoyCgd6cGFja2VkEgZ6ZmxvYXQaDmVsYXN0aWNfemZsb2F0IgRDYXN0KgkKAnRvGAGgAQIKLAoGemZsb2F0CgdzaXh0ZWVuEgV6ZnJhYxoNZWxhc3RpY196ZnJhYyIDRGl2CiAKBXpmcmFjEgN6aGkaC2VsYXN0aWNfemhpIgVGbG9vcgorCgN6aGkKB3NpeHRlZW4SBnpzaGlmdBoOZWxhc3RpY196c2hpZnQiA011bAonCgZ6ZmxvYXQKBnpzaGlmdBIDemxvGgtlbGFzdGljX3psbyIDU3ViCiYKA3psbwoEYXhpcxICemwaCmVsYXN0aWNfemwiCVVuc3F1ZWV6ZQomCgN6aGkKBGF4aXMSAnpoGgplbGFzdGljX3poIglVbnNxdWVlemUKPgoCemwKAnpoEgZ6cGFpcnMaDmVsYXN0aWNfenBhaXJzIgZDb25jYXQqFAoEYXhpcxj///////////8BoAECCjUKBnpwYWlycwoEemRpbRIJenVucGFja2VkGhFlbGFzdGljX3p1bnBhY2tlZCIHUmVzaGFwZQpNCiBtb2RlbF9lbWJlZF90b2tlbnNfd2VpZ2h0X3NjYWxlcwoJaW5wdXRfaWRzEgZzY2FsZXMaDmVsYXN0aWNfc2NhbGVzIgZHYXRoZXIKNwoJcXVucGFja2VkCgl6dW5wYWNrZWQSCGNlbnRlcmVkGhBlbGFzdGljX2NlbnRlcmVkIgNTdWIKLwoGc2NhbGVzCgRheGlzEgVzY2FsZRoNZWxhc3RpY19zY2FsZSIJVW5zcXVlZXplCjgKCGNlbnRlcmVkCgVzY2FsZRILZGVxdWFudGl6ZWQaE2VsYXN0aWNfZGVxdWFudGl6ZWQiA011bAp4CgtkZXF1YW50aXplZAoOZW1iZWRkaW5nU2hhcGUSIy9tb2RlbC9lbWJlZF90b2tlbnMvR2F0aGVyL291dHB1dF8wGitlbGFzdGljXy9tb2RlbC9lbWJlZF90b2tlbnMvR2F0aGVyL291dHB1dF8wIgdSZXNoYXBlKhQKAQEQASIEAACAQUIHc2l4dGVlbioXCgEBEAc6Cv///////////wFCBGF4aXMqEQoBBBAHOgQAACAgQgRxZGltKhEKAQQQBzoEAAAgAUIEemRpbSobCgEDEAc6BAAAgAhCDmVtYmVkZGluZ1NoYXBl",
};
export async function compatibleGraph(response) {
  const bytes = new Uint8Array(await response.arrayBuffer());
  const hash = Array.from(
    new Uint8Array(await crypto.subtle.digest("SHA-256", bytes)),
    (x) => x.toString(16).padStart(2, "0"),
  ).join("");
  if (
    hash !== "d1a705712e93aafaba1346b32245fa59e7857a46e2272003c0e8c524977e0de8"
  )
    throw Error("Unexpected model graph");
  const { start, old, offset, newSize, payload } = patch;
  const replacement = Uint8Array.from(atob(payload), (c) => c.charCodeAt(0));
  bytes.set(newSize, offset);
  const blob = new Blob([
    bytes.subarray(0, start),
    replacement,
    bytes.subarray(start + old),
  ]);
  return new Response(blob, {
    headers: {
      "content-length": String(blob.size),
      "content-type": "application/octet-stream",
    },
  });
}
