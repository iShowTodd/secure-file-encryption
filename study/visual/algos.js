/* Pure JavaScript teaching implementations for offline visualization & verification.
 * Reminder: The actual Secure File Encryption project does NOT implement AES/DES/PBKDF2/HMAC
 * from scratch; it calls .NET System.Security.Cryptography.
 */
(function (root) {
  'use strict';

  function hexToBytes(hex) {
    const clean = hex.replace(/\s+/g, '').toLowerCase();
    if (clean.length % 2 !== 0) throw new Error('Invalid hex length');
    const out = new Uint8Array(clean.length / 2);
    for (let i = 0; i < out.length; i++) {
      out[i] = parseInt(clean.slice(i * 2, i * 2 + 2), 16);
    }
    return out;
  }

  function bytesToHex(bytes) {
    return Array.from(bytes, b => b.toString(16).padStart(2, '0')).join('');
  }

  function cloneBytes(arr) {
    return new Uint8Array(arr);
  }

  // ==================== AES (FIPS-197) ====================
  const AES_SBOX = new Uint8Array([
    0x63,0x7c,0x77,0x7b,0xf2,0x6b,0x6f,0xc5,0x30,0x01,0x67,0x2b,0xfe,0xd7,0xab,0x76,
    0xca,0x82,0xc9,0x7d,0xfa,0x59,0x47,0xf0,0xad,0xd4,0xa2,0xaf,0x9c,0xa4,0x72,0xc0,
    0xb7,0xfd,0x93,0x26,0x36,0x3f,0xf7,0xcc,0x34,0xa5,0xe5,0xf1,0x71,0xd8,0x31,0x15,
    0x04,0xc7,0x23,0xc3,0x18,0x96,0x05,0x9a,0x07,0x12,0x80,0xe2,0xeb,0x27,0xb2,0x75,
    0x09,0x83,0x2c,0x1a,0x1b,0x6e,0x5a,0xa0,0x52,0x3b,0xd6,0xb3,0x29,0xe3,0x2f,0x84,
    0x53,0xd1,0x00,0xed,0x20,0xfc,0xb1,0x5b,0x6a,0xcb,0xbe,0x39,0x4a,0x4c,0x58,0xcf,
    0xd0,0xef,0xaa,0xfb,0x43,0x4d,0x33,0x85,0x45,0xf9,0x02,0x7f,0x50,0x3c,0x9f,0xa8,
    0x51,0xa3,0x40,0x8f,0x92,0x9d,0x38,0xf5,0xbc,0xb6,0xda,0x21,0x10,0xff,0xf3,0xd2,
    0xcd,0x0c,0x13,0xec,0x5f,0x97,0x44,0x17,0xc4,0xa7,0x7e,0x3d,0x64,0x5d,0x19,0x73,
    0x60,0x81,0x4f,0xdc,0x22,0x2a,0x90,0x88,0x46,0xee,0xb8,0x14,0xde,0x5e,0x0b,0xdb,
    0xe0,0x32,0x3a,0x0a,0x49,0x06,0x24,0x5c,0xc2,0xd3,0xac,0x62,0x91,0x95,0xe4,0x79,
    0xe7,0xc8,0x37,0x6d,0x8d,0xd5,0x4e,0xa9,0x6c,0x56,0xf4,0xea,0x65,0x7a,0xae,0x08,
    0xba,0x78,0x25,0x2e,0x1c,0xa6,0xb4,0xc6,0xe8,0xdd,0x74,0x1f,0x4b,0xbd,0x8b,0x8a,
    0x70,0x3e,0xb5,0x66,0x48,0x03,0xf6,0x0e,0x61,0x35,0x57,0xb9,0x86,0xc1,0x1d,0x9e,
    0xe1,0xf8,0x98,0x11,0x69,0xd9,0x8e,0x94,0x9b,0x1e,0x87,0xe9,0xce,0x55,0x28,0xdf,
    0x8c,0xa1,0x89,0x0d,0xbf,0xe6,0x42,0x68,0x41,0x99,0x2d,0x0f,0xb0,0x54,0xbb,0x16
  ]);

  const AES_RCON = [0x00, 0x01, 0x02, 0x04, 0x08, 0x10, 0x20, 0x40, 0x80, 0x1b, 0x36];

  function xtime(a) {
    return ((a << 1) ^ (a & 0x80 ? 0x1b : 0)) & 0xff;
  }

  function gfMul(a, b) {
    let res = 0;
    let aa = a;
    let bb = b;
    for (let i = 0; i < 8; i++) {
      if (bb & 1) res ^= aa;
      aa = xtime(aa);
      bb >>= 1;
    }
    return res & 0xff;
  }

  function aesExpandKey(keyBytes) {
    const Nk = keyBytes.length / 4; // 4 for AES-128, 8 for AES-256
    const Nr = Nk + 6;              // 10 for AES-128, 14 for AES-256
    const totalWords = 4 * (Nr + 1);
    const w = new Array(totalWords);
    const keyScheduleSteps = [];

    for (let i = 0; i < Nk; i++) {
      w[i] = [keyBytes[4*i], keyBytes[4*i+1], keyBytes[4*i+2], keyBytes[4*i+3]];
    }

    for (let i = Nk; i < totalWords; i++) {
      let temp = w[i - 1].slice();
      let op = 'XOR w[i-Nk]';
      if (i % Nk === 0) {
        // RotWord + SubWord + Rcon
        temp = [temp[1], temp[2], temp[3], temp[0]];
        temp = temp.map(b => AES_SBOX[b]);
        temp[0] ^= AES_RCON[i / Nk];
        op = `RotWord -> SubWord -> Rcon[${i / Nk}]`;
      } else if (Nk > 6 && i % Nk === 4) {
        temp = temp.map(b => AES_SBOX[b]);
        op = 'SubWord (AES-256 i%8==4)';
      }
      w[i] = [
        w[i - Nk][0] ^ temp[0],
        w[i - Nk][1] ^ temp[1],
        w[i - Nk][2] ^ temp[2],
        w[i - Nk][3] ^ temp[3]
      ];
      if (i < Nk + 8 || i % 4 === 0) {
        keyScheduleSteps.push({
          wordIndex: i,
          op,
          wordHex: bytesToHex(w[i])
        });
      }
    }

    const roundKeys = [];
    for (let r = 0; r <= Nr; r++) {
      const rk = new Uint8Array(16);
      for (let c = 0; c < 4; c++) {
        for (let row = 0; row < 4; row++) {
          rk[4 * c + row] = w[4 * r + c][row];
        }
      }
      roundKeys.push(rk);
    }

    return { Nr, Nk, roundKeys, keyScheduleSteps };
  }

  function aesAddRoundKey(state, rk) {
    const out = cloneBytes(state);
    for (let i = 0; i < 16; i++) out[i] ^= rk[i];
    return out;
  }

  function aesSubBytes(state) {
    const out = new Uint8Array(16);
    for (let i = 0; i < 16; i++) out[i] = AES_SBOX[state[i]];
    return out;
  }

  function aesShiftRows(state) {
    // State is column-major: index = 4*col + row
    const out = new Uint8Array(16);
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 4; c++) {
        out[4 * c + r] = state[4 * ((c + r) % 4) + r];
      }
    }
    return out;
  }

  function aesMixColumns(state) {
    const out = new Uint8Array(16);
    for (let c = 0; c < 4; c++) {
      const s0 = state[4 * c], s1 = state[4 * c + 1], s2 = state[4 * c + 2], s3 = state[4 * c + 3];
      out[4 * c]     = gfMul(2, s0) ^ gfMul(3, s1) ^ s2 ^ s3;
      out[4 * c + 1] = s0 ^ gfMul(2, s1) ^ gfMul(3, s2) ^ s3;
      out[4 * c + 2] = s0 ^ s1 ^ gfMul(2, s2) ^ gfMul(3, s3);
      out[4 * c + 3] = gfMul(3, s0) ^ s1 ^ s2 ^ gfMul(2, s3);
    }
    return out;
  }

  function aesEncryptBlockWithTrace(block16, keyBytes) {
    if (block16.length !== 16) throw new Error('AES block must be 16 bytes');
    if (keyBytes.length !== 16 && keyBytes.length !== 32) {
      throw new Error('AES key must be 16 or 32 bytes');
    }
    const { Nr, Nk, roundKeys, keyScheduleSteps } = aesExpandKey(keyBytes);
    const steps = [];
    let state = cloneBytes(block16);

    steps.push({
      round: 0,
      op: 'Input State (4x4 column-major)',
      state: cloneBytes(state),
      roundKey: roundKeys[0]
    });

    state = aesAddRoundKey(state, roundKeys[0]);
    steps.push({
      round: 0,
      op: 'Initial AddRoundKey (XOR K0)',
      state: cloneBytes(state),
      roundKey: roundKeys[0]
    });

    for (let r = 1; r <= Nr; r++) {
      state = aesSubBytes(state);
      steps.push({ round: r, op: `Round ${r}: SubBytes (S-box)`, state: cloneBytes(state), roundKey: roundKeys[r] });

      state = aesShiftRows(state);
      steps.push({ round: r, op: `Round ${r}: ShiftRows`, state: cloneBytes(state), roundKey: roundKeys[r] });

      if (r < Nr) {
        state = aesMixColumns(state);
        steps.push({ round: r, op: `Round ${r}: MixColumns`, state: cloneBytes(state), roundKey: roundKeys[r] });
      }

      state = aesAddRoundKey(state, roundKeys[r]);
      steps.push({
        round: r,
        op: r < Nr ? `Round ${r}: AddRoundKey (XOR K${r})` : `Final Round ${r}: AddRoundKey (NO MixColumns!)`,
        state: cloneBytes(state),
        roundKey: roundKeys[r]
      });
    }

    return { ciphertext: state, Nr, Nk, roundKeys, keyScheduleSteps, steps };
  }

  function aesEncryptBlock(block16, keyBytes) {
    return aesEncryptBlockWithTrace(block16, keyBytes).ciphertext;
  }

  // ==================== DES (FIPS 46-3) ====================
  const DES_IP = [
    58,50,42,34,26,18,10,2, 60,52,44,36,28,20,12,4,
    62,54,46,38,30,22,14,6, 64,56,48,40,32,24,16,8,
    57,49,41,33,25,17,9,1,  59,51,43,35,27,19,11,3,
    61,53,45,37,29,21,13,5, 63,55,47,39,31,23,15,7
  ];

  const DES_FP = [
    40,8,48,16,56,24,64,32, 39,7,47,15,55,23,63,31,
    38,6,46,14,54,22,62,30, 37,5,45,13,53,21,61,29,
    36,4,44,12,52,20,60,28, 35,3,43,11,51,19,59,27,
    34,2,42,10,50,18,58,26, 33,1,41,9,49,17,57,25
  ];

  const DES_E = [
    32,1,2,3,4,5, 4,5,6,7,8,9,
    8,9,10,11,12,13, 12,13,14,15,16,17,
    16,17,18,19,20,21, 20,21,22,23,24,25,
    24,25,26,27,28,29, 28,29,30,31,32,1
  ];

  const DES_P = [
    16,7,20,21, 29,12,28,17,
    1,15,23,26, 5,18,31,10,
    2,8,24,14,  32,27,3,9,
    19,13,30,6, 22,11,4,25
  ];

  const DES_PC1 = [
    57,49,41,33,25,17,9, 1,58,50,42,34,26,18,
    10,2,59,51,43,35,27, 19,11,3,60,52,44,36,
    63,55,47,39,31,23,15, 7,62,54,46,38,30,22,
    14,6,61,53,45,37,29, 21,13,5,28,20,12,4
  ];

  const DES_PC2 = [
    14,17,11,24,1,5, 3,28,15,6,21,10,
    23,19,12,4,26,8, 16,7,27,20,13,2,
    41,52,31,37,47,55, 30,40,51,45,33,48,
    44,49,39,56,34,53, 46,42,50,36,29,32
  ];

  const DES_SHIFTS = [1,1,2,2,2,2,2,2,1,2,2,2,2,2,2,1];

  const DES_SBOXES = [
    [
      [14,4,13,1,2,15,11,8,3,10,6,12,5,9,0,7],
      [0,15,7,4,14,2,13,1,10,6,12,11,9,5,3,8],
      [4,1,14,8,13,6,2,11,15,12,9,7,3,10,5,0],
      [15,12,8,2,4,9,1,7,5,11,3,14,10,0,6,13]
    ],
    [
      [15,1,8,14,6,11,3,4,9,7,2,13,12,0,5,10],
      [3,13,4,7,15,2,8,14,12,0,1,10,6,9,11,5],
      [0,14,7,11,10,4,13,1,5,8,12,6,9,3,2,15],
      [13,8,10,1,3,15,4,2,11,6,7,12,0,5,14,9]
    ],
    [
      [10,0,9,14,6,3,15,5,1,13,12,7,11,4,2,8],
      [13,7,0,9,3,4,6,10,2,8,5,14,12,11,15,1],
      [13,6,4,9,8,15,3,0,11,1,2,12,5,10,14,7],
      [1,10,13,0,6,9,8,7,4,15,14,3,11,5,2,12]
    ],
    [
      [7,13,14,3,0,6,9,10,1,2,8,5,11,12,4,15],
      [13,8,11,5,6,15,0,3,4,7,2,12,1,10,14,9],
      [10,6,9,0,12,11,7,13,15,1,3,14,5,2,8,4],
      [3,15,0,6,10,1,13,8,9,4,5,11,12,7,2,14]
    ],
    [
      [2,12,4,1,7,10,11,6,8,5,3,15,13,0,14,9],
      [14,11,2,12,4,7,13,1,5,0,15,10,3,9,8,6],
      [4,2,1,11,10,13,7,8,15,9,12,5,6,3,0,14],
      [11,8,12,7,1,14,2,13,6,15,0,9,10,4,5,3]
    ],
    [
      [12,1,10,15,9,2,6,8,0,13,3,4,14,7,5,11],
      [10,15,4,2,7,12,9,5,6,1,13,14,0,11,3,8],
      [9,14,15,5,2,8,12,3,7,0,4,10,1,13,11,6],
      [4,3,2,12,9,5,15,10,11,14,1,7,6,0,8,13]
    ],
    [
      [4,11,2,14,15,0,8,13,3,12,9,7,5,10,6,1],
      [13,0,11,7,4,9,1,10,14,3,5,12,2,15,8,6],
      [1,4,11,13,12,3,7,14,10,15,6,8,0,5,9,2],
      [6,11,13,8,1,4,10,7,9,5,0,15,14,2,3,12]
    ],
    [
      [13,2,8,4,6,15,11,1,10,9,3,14,5,0,12,7],
      [1,15,13,8,10,3,7,4,12,5,6,11,0,14,9,2],
      [7,11,4,1,9,12,14,2,0,6,10,13,15,3,5,8],
      [2,1,14,7,4,10,8,13,15,12,9,0,3,5,6,11]
    ]
  ];

  function bytesToBits(bytes) {
    const bits = [];
    for (let i = 0; i < bytes.length; i++) {
      for (let b = 7; b >= 0; b--) {
        bits.push((bytes[i] >> b) & 1);
      }
    }
    return bits;
  }

  function bitsToBytes(bits) {
    const out = new Uint8Array(bits.length / 8);
    for (let i = 0; i < out.length; i++) {
      let val = 0;
      for (let b = 0; b < 8; b++) {
        val = (val << 1) | bits[i * 8 + b];
      }
      out[i] = val;
    }
    return out;
  }

  function bitsToHex(bits) {
    return bytesToHex(bitsToBytes(bits));
  }

  function permute(bits, table) {
    return table.map(pos => bits[pos - 1]);
  }

  function leftShift28(half, n) {
    return half.slice(n).concat(half.slice(0, n));
  }

  function xorBits(a, b) {
    return a.map((v, i) => v ^ b[i]);
  }

  function desKeySchedule(key8) {
    if (key8.length !== 8) throw new Error('DES key must be 8 bytes');
    const keyBits = bytesToBits(key8);
    const pc1 = permute(keyBits, DES_PC1);
    let C = pc1.slice(0, 28);
    let D = pc1.slice(28, 56);
    const roundKeys = [];
    const scheduleInfo = [];

    for (let i = 0; i < 16; i++) {
      C = leftShift28(C, DES_SHIFTS[i]);
      D = leftShift28(D, DES_SHIFTS[i]);
      const cd = C.concat(D);
      const ki = permute(cd, DES_PC2);
      roundKeys.push(ki);
      scheduleInfo.push({
        round: i + 1,
        shift: DES_SHIFTS[i],
        C_hex: bitsToHex(C),
        D_hex: bitsToHex(D),
        K_hex: bitsToHex(ki)
      });
    }
    return { roundKeys, scheduleInfo };
  }

  function desF(r32, k48) {
    const expanded = permute(r32, DES_E);
    const xored = xorBits(expanded, k48);
    const sboxOut = [];
    for (let i = 0; i < 8; i++) {
      const chunk = xored.slice(i * 6, i * 6 + 6);
      const row = (chunk[0] << 1) | chunk[5];
      const col = (chunk[1] << 3) | (chunk[2] << 2) | (chunk[3] << 1) | chunk[4];
      const val = DES_SBOXES[i][row][col];
      for (let b = 3; b >= 0; b--) {
        sboxOut.push((val >> b) & 1);
      }
    }
    const pbox = permute(sboxOut, DES_P);
    return { expanded, xored, sboxOut, pbox };
  }

  function desEncryptBlockWithTrace(block8, key8) {
    if (block8.length !== 8) throw new Error('DES block must be 8 bytes');
    const { roundKeys, scheduleInfo } = desKeySchedule(key8);
    const inBits = bytesToBits(block8);
    const ipBits = permute(inBits, DES_IP);
    let L = ipBits.slice(0, 32);
    let R = ipBits.slice(32, 64);

    const rounds = [];
    const initial = {
      L0: bitsToHex(L),
      R0: bitsToHex(R),
      ipHex: bitsToHex(ipBits)
    };

    for (let i = 0; i < 16; i++) {
      const prevL = L.slice();
      const prevR = R.slice();
      const fRes = desF(prevR, roundKeys[i]);
      const nextL = prevR;
      const nextR = xorBits(prevL, fRes.pbox);
      rounds.push({
        round: i + 1,
        L_in: bitsToHex(prevL),
        R_in: bitsToHex(prevR),
        K_hex: bitsToHex(roundKeys[i]),
        expanded48: bitsToHex(fRes.expanded),
        xor48: bitsToHex(fRes.xored),
        sbox32: bitsToHex(fRes.sboxOut),
        pbox32: bitsToHex(fRes.pbox),
        L_out: bitsToHex(nextL),
        R_out: bitsToHex(nextR)
      });
      L = nextL;
      R = nextR;
    }

    // Pre-output swap (R16 || L16) then FP
    const preOutput = R.concat(L);
    const outBits = permute(preOutput, DES_FP);
    const ciphertext = bitsToBytes(outBits);

    return {
      ciphertext,
      initial,
      rounds,
      scheduleInfo,
      preOutputHex: bitsToHex(preOutput)
    };
  }

  function desEncryptBlock(block8, key8) {
    return desEncryptBlockWithTrace(block8, key8).ciphertext;
  }

  // ==================== PKCS7 + CBC / ECB ====================
  function pkcs7Pad(dataBytes, blockSize) {
    const rem = dataBytes.length % blockSize;
    const padLen = blockSize - rem;
    const out = new Uint8Array(dataBytes.length + padLen);
    out.set(dataBytes, 0);
    for (let i = dataBytes.length; i < out.length; i++) {
      out[i] = padLen;
    }
    return { padded: out, padLen };
  }

  function xorBytes(a, b) {
    const out = new Uint8Array(a.length);
    for (let i = 0; i < a.length; i++) out[i] = a[i] ^ b[i];
    return out;
  }

  function cbcEncryptWithTrace(dataBytes, keyBytes, ivBytes, blockSize, blockEncryptFn) {
    const { padded, padLen } = pkcs7Pad(dataBytes, blockSize);
    const numBlocks = padded.length / blockSize;
    const out = new Uint8Array(padded.length);
    let prev = cloneBytes(ivBytes);
    const blocks = [];

    for (let i = 0; i < numBlocks; i++) {
      const pBlock = padded.slice(i * blockSize, (i + 1) * blockSize);
      const xored = xorBytes(pBlock, prev);
      const cBlock = blockEncryptFn(xored, keyBytes);
      out.set(cBlock, i * blockSize);
      blocks.push({
        index: i + 1,
        plain: cloneBytes(pBlock),
        chainIn: cloneBytes(prev),
        xored: cloneBytes(xored),
        cipher: cloneBytes(cBlock)
      });
      prev = cBlock;
    }
    return { ciphertext: out, padded, padLen, blocks };
  }

  function ecbEncryptWithTrace(dataBytes, keyBytes, blockSize, blockEncryptFn) {
    const { padded, padLen } = pkcs7Pad(dataBytes, blockSize);
    const numBlocks = padded.length / blockSize;
    const out = new Uint8Array(padded.length);
    const blocks = [];
    for (let i = 0; i < numBlocks; i++) {
      const pBlock = padded.slice(i * blockSize, (i + 1) * blockSize);
      const cBlock = blockEncryptFn(pBlock, keyBytes);
      out.set(cBlock, i * blockSize);
      blocks.push({
        index: i + 1,
        plain: cloneBytes(pBlock),
        cipher: cloneBytes(cBlock)
      });
    }
    return { ciphertext: out, padded, padLen, blocks };
  }

  // ==================== SHA-256 & HMAC-SHA256 ====================
  const SHA256_K = new Uint32Array([
    0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,
    0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,
    0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,
    0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,
    0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,
    0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,
    0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,
    0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2
  ]);

  function rotr(x, n) {
    return (x >>> n) | (x << (32 - n));
  }

  function sha256(msgBytes) {
    const bitLen = msgBytes.length * 8;
    const withOne = msgBytes.length + 1;
    const rem = withOne % 64;
    const zeroPad = rem <= 56 ? 56 - rem : 120 - rem;
    const padded = new Uint8Array(withOne + zeroPad + 8);
    padded.set(msgBytes, 0);
    padded[msgBytes.length] = 0x80;
    const view = new DataView(padded.buffer);
    view.setUint32(padded.length - 8, Math.floor(bitLen / 0x100000000), false);
    view.setUint32(padded.length - 4, bitLen >>> 0, false);

    let h0 = 0x6a09e667, h1 = 0xbb67ae85, h2 = 0x3c6ef372, h3 = 0xa54ff53a;
    let h4 = 0x510e527f, h5 = 0x9b05688c, h6 = 0x1f83d9ab, h7 = 0x5be0cd19;

    const w = new Uint32Array(64);
    for (let offset = 0; offset < padded.length; offset += 64) {
      for (let i = 0; i < 16; i++) {
        w[i] = view.getUint32(offset + i * 4, false);
      }
      for (let i = 16; i < 64; i++) {
        const s0 = rotr(w[i - 15], 7) ^ rotr(w[i - 15], 18) ^ (w[i - 15] >>> 3);
        const s1 = rotr(w[i - 2], 17) ^ rotr(w[i - 2], 19) ^ (w[i - 2] >>> 10);
        w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
      }

      let a = h0, b = h1, c = h2, d = h3, e = h4, f = h5, g = h6, h = h7;
      for (let i = 0; i < 64; i++) {
        const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
        const ch = (e & f) ^ ((~e) & g);
        const temp1 = (h + S1 + ch + SHA256_K[i] + w[i]) >>> 0;
        const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
        const maj = (a & b) ^ (a & c) ^ (b & c);
        const temp2 = (S0 + maj) >>> 0;

        h = g; g = f; f = e; e = (d + temp1) >>> 0;
        d = c; c = b; b = a; a = (temp1 + temp2) >>> 0;
      }
      h0 = (h0 + a) >>> 0; h1 = (h1 + b) >>> 0; h2 = (h2 + c) >>> 0; h3 = (h3 + d) >>> 0;
      h4 = (h4 + e) >>> 0; h5 = (h5 + f) >>> 0; h6 = (h6 + g) >>> 0; h7 = (h7 + h) >>> 0;
    }

    const out = new Uint8Array(32);
    const ov = new DataView(out.buffer);
    [h0,h1,h2,h3,h4,h5,h6,h7].forEach((val, idx) => ov.setUint32(idx * 4, val, false));
    return out;
  }

  function hmacSha256(keyBytes, msgBytes) {
    const blockSize = 64;
    let k = keyBytes;
    if (k.length > blockSize) k = sha256(k);
    const kPad = new Uint8Array(blockSize);
    kPad.set(k, 0);
    const ipad = new Uint8Array(blockSize + msgBytes.length);
    const opad = new Uint8Array(blockSize + 32);
    for (let i = 0; i < blockSize; i++) {
      ipad[i] = kPad[i] ^ 0x36;
      opad[i] = kPad[i] ^ 0x5c;
    }
    ipad.set(msgBytes, blockSize);
    opad.set(sha256(ipad), blockSize);
    return sha256(opad);
  }

  function fixedTimeEquals(a, b) {
    if (a.length !== b.length) return false;
    let diff = 0;
    for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i];
    return diff === 0;
  }

  // ==================== Project Size & Brute-Force Formulas ====================
  function calcEncLayout(fileSizeBytes, algo) {
    const n = Math.max(0, Math.floor(Number(fileSizeBytes) || 0));
    const isAes = algo === 'AES';
    const algoBytes = 1;
    const saltBytes = 16;
    const ivBytes = isAes ? 16 : 8;
    const blockSize = isAes ? 16 : 8;
    const hmacBytes = 32;
    const padBytes = blockSize - (n % blockSize);
    const ciphertextBytes = n + padBytes;
    const totalBytes = algoBytes + saltBytes + ivBytes + ciphertextBytes + hmacBytes;
    return {
      algo,
      inputBytes: n,
      algoBytes,
      saltBytes,
      ivBytes,
      blockSize,
      padBytes,
      padValueHex: '0x' + padBytes.toString(16).padStart(2, '0').toUpperCase(),
      isFullExtraBlock: padBytes === blockSize,
      ciphertextBytes,
      hmacBytes,
      totalBytes
    };
  }

  function calcBruteForce(keyBits, guessesPerSecond) {
    // Use log10 to handle 2^256 cleanly without losing conceptual clarity
    const log10Total = keyBits * Math.LOG10E * Math.LN2;
    const log10Avg = (keyBits - 1) * Math.LOG10E * Math.LN2;
    const log10Sec = log10Avg - Math.log10(guessesPerSecond);
    const secPerYear = 365.25 * 24 * 3600;
    const log10Years = log10Sec - Math.log10(secPerYear);

    const totalKeysApprox = Math.pow(2, keyBits);
    const avgSec = Math.pow(10, log10Sec);
    const avgYears = Math.pow(10, log10Years);

    function formatDuration(sec) {
      if (sec < 1) return `${sec.toExponential(2)} seconds`;
      if (sec < 3600) return `${(sec / 60).toFixed(1)} minutes`;
      if (sec < 86400) return `${(sec / 3600).toFixed(1)} hours`;
      if (sec < secPerYear) return `${(sec / 86400).toFixed(1)} days`;
      const yrs = sec / secPerYear;
      if (yrs < 1e6) return `${yrs.toLocaleString(undefined, { maximumFractionDigits: 1 })} years`;
      return `~10^${log10Years.toFixed(1)} years`;
    }

    return {
      keyBits,
      log10Total,
      totalKeysLabel: keyBits <= 64 ? totalKeysApprox.toExponential(2) : `~10^${log10Total.toFixed(1)}`,
      avgSeconds: avgSec,
      avgYears,
      log10Years,
      durationLabel: formatDuration(avgSec)
    };
  }

  const api = {
    hexToBytes,
    bytesToHex,
    aesExpandKey,
    aesEncryptBlock,
    aesEncryptBlockWithTrace,
    desKeySchedule,
    desEncryptBlock,
    desEncryptBlockWithTrace,
    pkcs7Pad,
    cbcEncryptWithTrace,
    ecbEncryptWithTrace,
    sha256,
    hmacSha256,
    fixedTimeEquals,
    calcEncLayout,
    calcBruteForce
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  } else {
    root.CryptoVisualAlgos = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);
