namespace SecureFileApi.Interfaces;

public interface IKeyDerivationService
{
    (byte[] EncryptionKey, byte[] HmacKey) DeriveKeys(string password, byte[] salt, int encryptionKeySize);
}
