namespace SecureFileApi.Models.Requests;

public class CompareRequest
{
    public IFormFile? File { get; set; }
    public string? Password { get; set; }
}
