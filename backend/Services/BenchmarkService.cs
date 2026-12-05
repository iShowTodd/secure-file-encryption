using System.Diagnostics;
using SecureFileApi.Interfaces;
using SecureFileApi.Models.Enums;
using SecureFileApi.Models.Responses;

namespace SecureFileApi.Services;

public class BenchmarkService : IBenchmarkService
{
    private readonly CryptoServiceResolver _resolver;
    private readonly IHashService _hashService;

    public BenchmarkService(CryptoServiceResolver resolver, IHashService hashService)
    {
        _resolver = resolver;
        _hashService = hashService;
    }

    public CompareResult Compare(byte[] data, string password)
    {
        string originalHash = _hashService.ComputeSha256(data);

        // DES nominal key is 64 bits, effective strength is 56.
        AlgorithmResult aesResult = BenchmarkAlgorithm(AlgorithmType.AES, 256, data, originalHash, password);
        AlgorithmResult desResult = BenchmarkAlgorithm(AlgorithmType.DES, 56, data, originalHash, password);

        return new CompareResult
        {
            OriginalSizeBytes = data.Length,
            Aes = aesResult,
            Des = desResult
        };
    }

    private AlgorithmResult BenchmarkAlgorithm(
        AlgorithmType algorithm,
        int keySizeBits,
        byte[] data,
        string originalHash,
        string password)
    {
        ICryptoService service = _resolver.GetService(algorithm);

        byte[] warmupData = [1, 2, 3, 4];
        byte[] warmupEncrypted = service.Encrypt(warmupData, password);
        _ = service.Decrypt(warmupEncrypted, password);

        long encryptStart = Stopwatch.GetTimestamp();
        byte[] encrypted = service.Encrypt(data, password);
        double encryptTimeMs = Stopwatch.GetElapsedTime(encryptStart).TotalMilliseconds;

        long decryptStart = Stopwatch.GetTimestamp();
        byte[] decrypted = service.Decrypt(encrypted, password);
        double decryptTimeMs = Stopwatch.GetElapsedTime(decryptStart).TotalMilliseconds;

        string decryptedHash = _hashService.ComputeSha256(decrypted);

        return new AlgorithmResult
        {
            Algorithm = algorithm.ToString(),
            EncryptTimeMs = encryptTimeMs,
            DecryptTimeMs = decryptTimeMs,
            EncryptedSizeBytes = encrypted.Length,
            KeySizeBits = keySizeBits,
            IntegrityOk = string.Equals(originalHash, decryptedHash, StringComparison.Ordinal)
        };
    }
}
