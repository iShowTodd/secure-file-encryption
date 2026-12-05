using SecureFileApi.Models.Enums;

namespace SecureFileApi.Models.Requests;

public class EncryptRequest
{
    public IFormFile? File { get; set; }
    public string? Password { get; set; }
    public AlgorithmType Algorithm { get; set; }
}
