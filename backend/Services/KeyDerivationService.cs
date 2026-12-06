using System.Security.Cryptography;
using Microsoft.Extensions.Options;
using SecureFileApi.Interfaces;
using SecureFileApi.Options;

namespace SecureFileApi.Services;

public class KeyDerivationService : IKeyDerivationService
{
    private readonly CryptoOptions _options;

    public KeyDerivationService(IOptions<CryptoOptions> options)
    {
        _options = options.Value;
    }

    public (byte[] EncryptionKey, byte[] HmacKey) DeriveKeys(string password, byte[] salt, int encryptionKeySize)
    {
        // PBKDF2 slows down brute-force attacks by turning a weak password into strong key bytes,
        // the random salt ensures every file gets a unique derived key even with the same password,
        // and deriving extra bytes gives us a separate key for HMAC verification.
        byte[] derived = Rfc2898DeriveBytes.Pbkdf2(
            password,
            salt,
            _options.Pbkdf2Iterations,
            HashAlgorithmName.SHA256,
            encryptionKeySize + 32);

        byte[] encryptionKey = derived[..encryptionKeySize]; // Encrypt the file
        byte[] hmacKey = derived[encryptionKeySize..]; // Integrare to make that its done efficiently

        return (encryptionKey, hmacKey);
    }
}
