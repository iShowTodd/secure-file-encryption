# Secure File Encryption System (`SecureFileApi`)

An ASP.NET Core Web API (.NET 10) for encrypting, decrypting, benchmarking, and verifying files using built-in `System.Security.Cryptography` primitives (AES-256 and DES in CBC mode with PBKDF2 key derivation and HMAC-SHA256 integrity verification).

## How to Run

1. From the project root, start the API:
   ```bash
   dotnet run
   ```
2. Open Swagger UI in your browser:
   - `http://localhost:5168/swagger`

Configuration defaults are in `appsettings.json` under the `"Crypto"` section (`Pbkdf2Iterations: 100000`, `SaltSize: 16`, `MaxFileSizeMb: 50`).

## Endpoints

All endpoints use `multipart/form-data` under `/api/crypto`.

### `POST /api/crypto/encrypt`
Encrypts an uploaded file using `AES` (1) or `DES` (2) and returns `<originalName>.enc` as a file download.
```bash
curl -X POST http://localhost:5168/api/crypto/encrypt \
  -F "File=@sample.txt" \
  -F "Password=MyStrongPassword" \
  -F "Algorithm=AES" \
  -o sample.txt.enc
```

### `POST /api/crypto/decrypt`
Detects the algorithm from byte `0` of the encrypted file, verifies the HMAC and password, decrypts the payload, and returns the original file (strips `.enc`, or appends `.dec` if the filename does not end with `.enc`).
```bash
curl -X POST http://localhost:5168/api/crypto/decrypt \
  -F "File=@sample.txt.enc" \
  -F "Password=MyStrongPassword" \
  -o sample.txt
```

### `POST /api/crypto/compare`
Benchmarks AES-256 and DES on the uploaded file (after a warm-up run per algorithm) and returns JSON with encrypt/decrypt times in milliseconds, encrypted sizes, key bit-strengths (`256` vs `56`), and SHA-256 integrity checks.
```bash
curl -X POST http://localhost:5168/api/crypto/compare \
  -F "File=@sample.txt" \
  -F "Password=MyStrongPassword"
```

### `POST /api/crypto/verify`
Computes lowercase hex SHA-256 hashes of `OriginalFile` and `DecryptedFile` and returns both hashes plus `isIdentical`.
```bash
curl -X POST http://localhost:5168/api/crypto/verify \
  -F "OriginalFile=@sample.txt" \
  -F "DecryptedFile=@sample_decrypted.txt"
```

## Design

- **PBKDF2 (`Rfc2898DeriveBytes.Pbkdf2`, SHA-256, 100,000 iterations):** Stretches a user password into cryptographically strong key material so brute-force guessing is slow, deriving `encryptionKeySize + 32` bytes to produce two independent keys (an encryption key and a 32-byte HMAC key).
- **Random Salt (`16` bytes per file):** Generated with `RandomNumberGenerator.GetBytes` on every encryption so the same password never produces the same derived keys across different files.
- **Random IV (`16` bytes for AES, `8` bytes for DES):** Generated per encryption so identical plaintext blocks encrypt to different ciphertext blocks.
- **CBC + PKCS7 (`EncryptCbc` / `DecryptCbc`):** Chains ciphertext blocks together using the random IV and pads the final block to the cipher's block size.
- **Encrypt-then-MAC (HMAC-SHA256):** Computes `HMACSHA256.HashData` over `[algorithm id + salt + IV + ciphertext]` after encryption. During decryption, the HMAC is recomputed and verified with `CryptographicOperations.FixedTimeEquals` **before** calling `DecryptCbc`, rejecting wrong passwords (`400`) or tampered files without leaking padding oracle errors.
- **Encrypted File Layout:**
  ```text
  [1 byte Algorithm ID] [16-byte Salt] [IV (16B AES / 8B DES)] [Ciphertext] [32-byte HMAC-SHA256]
  ```
- **Why AES is Preferred Over DES:** DES uses a 64-bit nominal key with only **56 effective bits** (and a small 64-bit block size), making it vulnerable to brute-force attacks on modern hardware. AES-256 uses a **256-bit key**, a 128-bit block size, and hardware acceleration (AES-NI), making it both dramatically stronger and faster on larger files.
