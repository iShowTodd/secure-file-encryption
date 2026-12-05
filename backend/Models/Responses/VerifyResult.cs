namespace SecureFileApi.Models.Responses;

public class VerifyResult
{
    public string OriginalSha256 { get; set; } = string.Empty;
    public string DecryptedSha256 { get; set; } = string.Empty;
    public bool IsIdentical { get; set; }
}
