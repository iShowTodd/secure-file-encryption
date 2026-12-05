using SecureFileApi.Exceptions;
using SecureFileApi.Interfaces;
using SecureFileApi.Models.Enums;

namespace SecureFileApi.Services;

public class CryptoServiceResolver
{
    private readonly IEnumerable<ICryptoService> _services;

    public CryptoServiceResolver(IEnumerable<ICryptoService> services)
    {
        _services = services;
    }

    public ICryptoService GetService(AlgorithmType algorithm)
    {
        foreach (var service in _services)
        {
            if (service.Algorithm == algorithm)
            {
                return service;
            }
        }

        throw new NotSupportedException($"Encryption algorithm '{algorithm}' is not supported.");
    }

    public ICryptoService GetServiceFromEncryptedFile(byte[] encryptedData)
    {
        if (encryptedData == null || encryptedData.Length == 0)
        {
            throw new CorruptedFileException("The encrypted file is empty or corrupted.");
        }

        byte algorithmId = encryptedData[0];
        if (!Enum.IsDefined(typeof(AlgorithmType), (int)algorithmId))
        {
            throw new CorruptedFileException("Unknown encryption algorithm in file header.");
        }

        var algorithm = (AlgorithmType)algorithmId;
        foreach (var service in _services)
        {
            if (service.Algorithm == algorithm)
            {
                return service;
            }
        }

        throw new CorruptedFileException("Unsupported encryption algorithm in file header.");
    }
}
