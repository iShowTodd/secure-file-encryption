using SecureFileApi.Models.Enums;

namespace SecureFileApi.Interfaces;

public interface ICryptoService
{
    AlgorithmType Algorithm { get; }
    byte[] Encrypt(byte[] data, string password);
    byte[] Decrypt(byte[] encryptedData, string password);
}
