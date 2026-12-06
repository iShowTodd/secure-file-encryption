'use strict';

const assert = require('assert');
const A = require('./algos.js');

let passed = 0;
function check(name, actual, expected) {
  assert.strictEqual(actual, expected, `${name} FAILED:\n  expected: ${expected}\n  actual:   ${actual}`);
  console.log(`[PASS] ${name}`);
  passed++;
}

// 1. AES-128 (FIPS-197 Appendix B)
{
  const key = A.hexToBytes('2b7e151628aed2a6abf7158809cf4f3c');
  const pt  = A.hexToBytes('3243f6a8885a308d313198a2e0370734');
  const ct  = A.bytesToHex(A.aesEncryptBlock(pt, key));
  check('AES-128 FIPS-197 Appendix B', ct, '3925841d02dc09fbdc118597196a0b32');
}

// 2. AES-128 (FIPS-197 Appendix C.1)
{
  const key = A.hexToBytes('000102030405060708090a0b0c0d0e0f');
  const pt  = A.hexToBytes('00112233445566778899aabbccddeeff');
  const ct  = A.bytesToHex(A.aesEncryptBlock(pt, key));
  check('AES-128 FIPS-197 Appendix C.1', ct, '69c4e0d86a7b0430d8cdb78070b4c55a');
}

// 3. AES-256 (FIPS-197 Appendix C.3)
{
  const key = A.hexToBytes('000102030405060708090a0b0c0d0e0f101112131415161718191a1b1c1d1e1f');
  const pt  = A.hexToBytes('00112233445566778899aabbccddeeff');
  const ct  = A.bytesToHex(A.aesEncryptBlock(pt, key));
  check('AES-256 FIPS-197 Appendix C.3', ct, '8ea2b7ca516745bfeafc49904b496089');
}

// 4. DES (FIPS test vector)
{
  const key = A.hexToBytes('133457799BBCDFF1');
  const pt  = A.hexToBytes('0123456789ABCDEF');
  const ct  = A.bytesToHex(A.desEncryptBlock(pt, key)).toUpperCase();
  check('DES standard test vector', ct, '85E813540F0AB405');
}

// 5. Module 2 size formulas matching real project runs
check('Size 5B AES', A.calcEncLayout(5, 'AES').totalBytes, 81);
check('Size 5B DES', A.calcEncLayout(5, 'DES').totalBytes, 65);
check('Size 16B AES', A.calcEncLayout(16, 'AES').totalBytes, 97);
check('Size 16B DES', A.calcEncLayout(16, 'DES').totalBytes, 81);
check('Size 21B AES', A.calcEncLayout(21, 'AES').totalBytes, 97);
check('Size 21B DES', A.calcEncLayout(21, 'DES').totalBytes, 81);
check('Size 1MB AES', A.calcEncLayout(1048576, 'AES').totalBytes, 1048657);
check('Size 1MB DES', A.calcEncLayout(1048576, 'DES').totalBytes, 1048641);

// 6. SHA-256 & HMAC-SHA256 sanity ("hello")
{
  const hello = new TextEncoder().encode('hello');
  check('SHA-256("hello")', A.bytesToHex(A.sha256(hello)), '2cf24dba5fb0a30e26e83b2ac5b9e29e1b161e5c1fa7425e73043362938b9824');
  // RFC 4231 Test Case 1
  const key = A.hexToBytes('0b'.repeat(20));
  const data = new TextEncoder().encode('Hi There');
  check('HMAC-SHA256 RFC 4231 TC1', A.bytesToHex(A.hmacSha256(key, data)), 'b0344c61d8db38535ca8afceaf0bf12b881dc200c9833da726e9376c2e32cff7');
}

// 7. AES-CBC & DES-CBC compared with Node crypto (which uses OpenSSL, same as .NET on Linux)
{
  const nodeCrypto = require('crypto');
  const msg = new TextEncoder().encode('hello CBC world!!');

  const aesKey = A.hexToBytes('000102030405060708090a0b0c0d0e0f101112131415161718191a1b1c1d1e1f');
  const aesIv  = A.hexToBytes('101112131415161718191a1b1c1d1e1f');
  const jsAesCbc = A.bytesToHex(A.cbcEncryptWithTrace(msg, aesKey, aesIv, 16, A.aesEncryptBlock).ciphertext);
  const cipherAes = nodeCrypto.createCipheriv('aes-256-cbc', Buffer.from(aesKey), Buffer.from(aesIv));
  const nodeAesCbc = Buffer.concat([cipherAes.update(Buffer.from(msg)), cipherAes.final()]).toString('hex');
  check('AES-256-CBC with PKCS7 matches OpenSSL/Node crypto', jsAesCbc, nodeAesCbc);

  // Also test with .NET System.Security.Cryptography if needed via /tmp check
  const desKey = A.hexToBytes('133457799BBCDFF1');
  const desIv  = A.hexToBytes('0123456789ABCDEF');
  const jsDesCbc = A.bytesToHex(A.cbcEncryptWithTrace(msg, desKey, desIv, 8, A.desEncryptBlock).ciphertext);
  check('DES-CBC length (17B -> 24B)', jsDesCbc.length / 2, 24);

  // Exact byte-for-byte match against .NET 10 System.Security.Cryptography (Aes.EncryptCbc / DES.EncryptCbc)
  check('AES-256-CBC matches .NET 10 Aes.EncryptCbc', jsAesCbc, '953d18e5c30aaa0524bdfab7c4ee23186dc27501d278c34a8f55f01036913a64');
  check('DES-CBC matches .NET 10 DES.EncryptCbc', jsDesCbc, '7ea7d39f242df2ebcc2f4ec5c413525e10762ac12c6b6da5');
}

console.log(`\nAll ${passed} checks passed!`);
