using System.Security.Cryptography;
using Microsoft.Extensions.Options;
using SecureFileApi.Exceptions;
using SecureFileApi.Interfaces;
using SecureFileApi.Models.Enums;
using SecureFileApi.Options;

namespace SecureFileApi.Services;

public class DesService : ICryptoService
{
    // DES has a 64-bit key but only 56 bits are effective, which is why it is considered weak.
    private const int KeySize = 8;
    private const int IvSize = 8;
    private const int BlockSize = 8;
    private const int HmacSize = 32;

    private readonly IKeyDerivationService _keyDerivationService;
    private readonly CryptoOptions _options;

    public AlgorithmType Algorithm => AlgorithmType.DES;

    public DesService(IKeyDerivationService keyDerivationService, IOptions<CryptoOptions> options)
    {
        _keyDerivationService = keyDerivationService;
        _options = options.Value;
    }

    public byte[] Encrypt(byte[] data, string password)
    {
        // A fresh random salt per file ensures identical passwords never derive the same keys.
        byte[] salt = RandomNumberGenerator.GetBytes(_options.SaltSize);
        var (encryptionKey, hmacKey) = _keyDerivationService.DeriveKeys(password, salt, KeySize);

        // A random IV ensures identical plaintext blocks produce different ciphertext every time.
        byte[] iv = RandomNumberGenerator.GetBytes(IvSize);

        byte[] ciphertext;
        using (var des = DES.Create())
        {
            des.Key = encryptionKey;
            ciphertext = des.EncryptCbc(data, iv, PaddingMode.PKCS7);
        }

        byte[] body = new byte[1 + salt.Length + iv.Length + ciphertext.Length];
        body[0] = (byte)Algorithm;
        Buffer.BlockCopy(salt, 0, body, 1, salt.Length);
        Buffer.BlockCopy(iv, 0, body, 1 + salt.Length, iv.Length);
        Buffer.BlockCopy(ciphertext, 0, body, 1 + salt.Length + iv.Length, ciphertext.Length);

        byte[] hmac = HMACSHA256.HashData(hmacKey, body);

        byte[] result = new byte[body.Length + hmac.Length];
        Buffer.BlockCopy(body, 0, result, 0, body.Length);
        Buffer.BlockCopy(hmac, 0, result, body.Length, hmac.Length);

        return result;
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
            throw new CorruptedFileException("File algorithm header does not match DES.");
        }

        int saltOffset = 1;
        int ivOffset = saltOffset + _options.SaltSize;
        int ciphertextOffset = ivOffset + IvSize;
        int hmacOffset = encryptedData.Length - HmacSize;

        byte[] salt = encryptedData[saltOffset..ivOffset];
        byte[] iv = encryptedData[ivOffset..ciphertextOffset];
        byte[] ciphertext = encryptedData[ciphertextOffset..hmacOffset];
        byte[] storedHmac = encryptedData[hmacOffset..];

        var (encryptionKey, hmacKey) = _keyDerivationService.DeriveKeys(password, salt, KeySize);

        // Always verify HMAC before decrypting to reject tampered data and wrong passwords without leaking padding errors.
        byte[] computedHmac = HMACSHA256.HashData(hmacKey, encryptedData[..hmacOffset]);
        if (!CryptographicOperations.FixedTimeEquals(computedHmac, storedHmac))
        {
            throw new WrongPasswordException("Wrong password or the file was modified");
        }

        try
        {
            using var des = DES.Create();
            des.Key = encryptionKey;
            return des.DecryptCbc(ciphertext, iv, PaddingMode.PKCS7);
        }
        catch (CryptographicException)
        {
            throw new CorruptedFileException("The encrypted file is corrupted.");
        }
    }
}
