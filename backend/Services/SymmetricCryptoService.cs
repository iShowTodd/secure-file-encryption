using System.Security.Cryptography;
using Microsoft.Extensions.Options;
using SecureFileApi.Exceptions;
using SecureFileApi.Interfaces;
using SecureFileApi.Models.Enums;
using SecureFileApi.Options;

namespace SecureFileApi.Services;

public abstract class SymmetricCryptoService : ICryptoService
{
    private const int HmacSize = 32;

    private readonly IKeyDerivationService _keyDerivationService;
    private readonly CryptoOptions _options;

    public abstract AlgorithmType Algorithm { get; }
    protected abstract int KeySize { get; }
    protected abstract int IvSize { get; }
    protected abstract int BlockSize { get; }

    protected SymmetricCryptoService(IKeyDerivationService keyDerivationService, IOptions<CryptoOptions> options)
    {
        _keyDerivationService = keyDerivationService;
        _options = options.Value;
    }

    protected abstract SymmetricAlgorithm CreateAlgorithm();

    public byte[] Encrypt(byte[] data, string password)
    {
        byte[] salt = RandomNumberGenerator.GetBytes(_options.SaltSize);
        var (encryptionKey, hmacKey) = _keyDerivationService.DeriveKeys(password, salt, KeySize);

        byte[] iv = RandomNumberGenerator.GetBytes(IvSize);

        using var algorithm = CreateAlgorithm(); // DES.Create / AES.Create the object will dispose after we finish the process
        algorithm.Key = encryptionKey;
        byte[] ciphertext = algorithm.EncryptCbc(data, iv, PaddingMode.PKCS7);

        byte[] body = [(byte)Algorithm, .. salt, .. iv, .. ciphertext];

        byte[] hmac = HMACSHA256.HashData(hmacKey, body);

        return [.. body, .. hmac];
    }

    public byte[] Decrypt(byte[] encryptedData, string password)
    {
        int minLength = 1 + _options.SaltSize + IvSize + BlockSize + HmacSize;
        if (encryptedData == null || encryptedData.Length < minLength)
        {
            throw new CorruptedFileException("The encrypted file is too short or corrupted.");
        }

        if (encryptedData[0] != (byte)Algorithm)
        {
            throw new CorruptedFileException($"File algorithm header does not match {Algorithm}.");
        }

        int saltEnd = 1 + _options.SaltSize;
        int ivEnd = saltEnd + IvSize;
        int hmacStart = encryptedData.Length - HmacSize;

        byte[] salt = encryptedData[1..saltEnd];
        byte[] iv = encryptedData[saltEnd..ivEnd];
        byte[] ciphertext = encryptedData[ivEnd..hmacStart];
        byte[] storedHmac = encryptedData[hmacStart..];

        var (encryptionKey, hmacKey) = _keyDerivationService.DeriveKeys(password, salt, KeySize);

        byte[] computedHmac = HMACSHA256.HashData(hmacKey, encryptedData[..hmacStart]);
        if (!CryptographicOperations.FixedTimeEquals(computedHmac, storedHmac))
        {
            throw new WrongPasswordException("Wrong password or the file was modified");
        }

        try
        {
            using var algorithm = CreateAlgorithm();
            algorithm.Key = encryptionKey;
            return algorithm.DecryptCbc(ciphertext, iv, PaddingMode.PKCS7);
        }
        catch (CryptographicException)
        {
            throw new CorruptedFileException("The encrypted file is corrupted.");
        }
    }
}
