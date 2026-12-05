using System.Security.Cryptography;
using SecureFileApi.Interfaces;

namespace SecureFileApi.Services;

public class HashService : IHashService
{
    public string ComputeSha256(byte[] data)
    {
        byte[] hash = SHA256.HashData(data);
        return Convert.ToHexString(hash).ToLowerInvariant();
    }
}
