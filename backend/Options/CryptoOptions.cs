namespace SecureFileApi.Options;

public class CryptoOptions
{
    public int Pbkdf2Iterations { get; set; } = 100000;
    public int SaltSize { get; set; } = 16;
    public int MaxFileSizeMb { get; set; } = 50;
}
