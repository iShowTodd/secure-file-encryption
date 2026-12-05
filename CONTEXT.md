# Secure File Encryption System - Shared Context

## What this is
A small university project: an ASP.NET Core Web API in C# (.NET 8 or newer).
No database, no authentication, no external crypto libraries (only System.Security.Cryptography).
The only NuGet package allowed is Swashbuckle.AspNetCore (for Swagger UI) if the template lacks it.
The developer is a student with no ASP.NET Core experience: code must be simple and readable.

## Rules for the agent
- Do ONLY the phase you are asked to do. Do not create files that belong to later phases.
- Do not rewrite finished files from earlier phases, except tiny fixes. Tell me about any fix.
- Do not invent APIs. If unsure a method exists, compile to check. Use only the crypto methods named below.
- Simple code: short methods, plain if/loops. No Repository, MediatR, AutoMapper, base classes, generics tricks, extra layers or folders.
- Comments only for WHY of crypto steps (salt, IV, PBKDF2, HMAC, check-before-decrypt). No obvious comments.
- Never log or return the password. Use "using" for IDisposable objects.
- Namespace = SecureFileApi.<FolderName> (example: SecureFileApi.Services).
- When a phase passes, run: git add -A and git commit -m "Phase N done". Then update the Progress section below and STOP.

## Final folder structure (no other folders)
Controllers/CryptoController.cs
Interfaces/ICryptoService.cs, IKeyDerivationService.cs, IHashService.cs, IBenchmarkService.cs
Services/AesService.cs, DesService.cs, KeyDerivationService.cs, HashService.cs, BenchmarkService.cs, CryptoServiceResolver.cs
Models/Enums/AlgorithmType.cs
Models/Requests/EncryptRequest.cs, DecryptRequest.cs, CompareRequest.cs, VerifyRequest.cs
Models/Responses/CompareResult.cs (also holds AlgorithmResult), VerifyResult.cs
Exceptions/WrongPasswordException.cs, CorruptedFileException.cs
Middleware/GlobalExceptionHandler.cs
Options/CryptoOptions.cs
Program.cs

## Exact contracts (use these names and signatures exactly)
enum AlgorithmType { AES = 1, DES = 2 }

class CryptoOptions { int Pbkdf2Iterations = 100000; int SaltSize = 16; int MaxFileSizeMb = 50; }
  (bound from appsettings.json section "Crypto")

interface IHashService { string ComputeSha256(byte[] data); }   // lowercase hex

interface IKeyDerivationService {
  (byte[] EncryptionKey, byte[] HmacKey) DeriveKeys(string password, byte[] salt, int encryptionKeySize);
}
  // Rfc2898DeriveBytes.Pbkdf2(password, salt, iterations, HashAlgorithmName.SHA256, encryptionKeySize + 32)
  // first encryptionKeySize bytes = encryption key, last 32 bytes = HMAC key

interface ICryptoService {
  AlgorithmType Algorithm { get; }
  byte[] Encrypt(byte[] data, string password);
  byte[] Decrypt(byte[] encryptedData, string password);
}

class CryptoServiceResolver {   // constructor takes IEnumerable<ICryptoService>
  ICryptoService GetService(AlgorithmType algorithm);
  ICryptoService GetServiceFromEncryptedFile(byte[] encryptedData);  // reads byte 0; unknown or empty -> CorruptedFileException
}

interface IBenchmarkService { CompareResult Compare(byte[] data, string password); }

Request classes (for [FromForm]):
  EncryptRequest { IFormFile File; string Password; AlgorithmType Algorithm }
  DecryptRequest { IFormFile File; string Password }
  CompareRequest { IFormFile File; string Password }
  VerifyRequest  { IFormFile OriginalFile; IFormFile DecryptedFile }

Response classes:
  AlgorithmResult { string Algorithm; double EncryptTimeMs; double DecryptTimeMs; int EncryptedSizeBytes; int KeySizeBits; bool IntegrityOk }
  CompareResult   { int OriginalSizeBytes; AlgorithmResult Aes; AlgorithmResult Des }
  VerifyResult    { string OriginalSha256; string DecryptedSha256; bool IsIdentical }

## Crypto design (AesService and DesService both follow this; a little duplication is fine)
Key sizes: AES = 32-byte key (256-bit), IV 16 bytes. DES = 8-byte key (56 effective bits), IV 8 bytes.
Mode: CBC + PKCS7. Use Aes.Create() / DES.Create(), set .Key, then EncryptCbc(data, iv, PaddingMode.PKCS7) / DecryptCbc(...).
Random bytes: RandomNumberGenerator.GetBytes(n). HMAC: HMACSHA256.HashData(hmacKey, bytes).

File layout: [1 byte algorithm id][salt (SaltSize bytes)][IV][ciphertext][32-byte HMAC]
HMAC covers: algorithm byte + salt + IV + ciphertext (everything before the HMAC).

Encrypt: new random salt -> DeriveKeys -> new random IV -> EncryptCbc -> build body -> HMAC -> body + HMAC.
Decrypt:
  1. File too short for the layout (need at least 1 + salt + IV + one block + 32 bytes) -> CorruptedFileException
  2. First byte must equal this service's Algorithm, else CorruptedFileException
  3. Split salt / IV / ciphertext / HMAC, DeriveKeys with the password
  4. Recompute HMAC, compare with CryptographicOperations.FixedTimeEquals.
     Mismatch -> WrongPasswordException("Wrong password or the file was modified")
  5. ONLY after the HMAC matches: DecryptCbc. If it throws CryptographicException -> CorruptedFileException

## Endpoints (multipart/form-data, base route /api/crypto)
POST encrypt : EncryptRequest -> file download "<originalName>.enc"
POST decrypt : DecryptRequest -> file download (strip ".enc"; if name has no ".enc", append ".dec")
POST compare : CompareRequest -> JSON CompareResult
POST verify  : VerifyRequest  -> JSON VerifyResult
Controller stays thin: validate (file present, not empty, password not empty, size <= MaxFileSizeMb), read file into byte[], call a service, return result. No crypto logic in the controller.
Error mapping (GlobalExceptionHandler, IExceptionHandler, ProblemDetails JSON):
  WrongPasswordException -> 400, CorruptedFileException -> 422, anything else -> 500 with a generic message.

## Progress
Phase 1: not done
Phase 2: not done
Phase 3: not done
Phase 4: not done
Phase 5: not done
Phase 6: not done
