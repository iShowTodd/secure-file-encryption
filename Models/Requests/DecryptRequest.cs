namespace SecureFileApi.Models.Requests;

public class DecryptRequest
{
    public IFormFile? File { get; set; }
    public string? Password { get; set; }
}
