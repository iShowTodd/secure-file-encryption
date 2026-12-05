namespace SecureFileApi.Models.Requests;

public class VerifyRequest
{
    public IFormFile? OriginalFile { get; set; }
    public IFormFile? DecryptedFile { get; set; }
}
