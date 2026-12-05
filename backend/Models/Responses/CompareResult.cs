namespace SecureFileApi.Models.Responses;

public class AlgorithmResult
{
    public string Algorithm { get; set; } = string.Empty;
    public double EncryptTimeMs { get; set; }
    public double DecryptTimeMs { get; set; }
    public int EncryptedSizeBytes { get; set; }
    public int KeySizeBits { get; set; }
    public bool IntegrityOk { get; set; }
}

public class CompareResult
{
    public int OriginalSizeBytes { get; set; }
    public AlgorithmResult Aes { get; set; } = new();
    public AlgorithmResult Des { get; set; } = new();
}
