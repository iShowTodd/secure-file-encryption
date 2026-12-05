using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.Options;
using SecureFileApi.Interfaces;
using SecureFileApi.Models.Requests;
using SecureFileApi.Models.Responses;
using SecureFileApi.Options;
using SecureFileApi.Services;

namespace SecureFileApi.Controllers;

[ApiController]
[Route("api/crypto")]
public class CryptoController : ControllerBase
{
    private readonly CryptoServiceResolver _resolver;
    private readonly IBenchmarkService _benchmarkService;
    private readonly IHashService _hashService;
    private readonly CryptoOptions _options;

    public CryptoController(
        CryptoServiceResolver resolver,
        IBenchmarkService benchmarkService,
        IHashService hashService,
        IOptions<CryptoOptions> options)
    {
        _resolver = resolver;
        _benchmarkService = benchmarkService;
        _hashService = hashService;
        _options = options.Value;
    }

    [HttpPost("encrypt")]
    public async Task<IActionResult> Encrypt([FromForm] EncryptRequest request)
    {
        var validationError = ValidateFileAndPassword(request.File, request.Password);
        if (validationError != null)
        {
            return validationError;
        }

        if (!Enum.IsDefined(request.Algorithm))
        {
            return Problem(detail: "Unsupported encryption algorithm.", statusCode: StatusCodes.Status400BadRequest);
        }

        byte[] data = await ReadFileBytesAsync(request.File!);
        var service = _resolver.GetService(request.Algorithm);
        byte[] encrypted = service.Encrypt(data, request.Password!);

        string downloadName = $"{Path.GetFileName(request.File!.FileName)}.enc";
        return File(encrypted, "application/octet-stream", downloadName);
    }

    [HttpPost("decrypt")]
    public async Task<IActionResult> Decrypt([FromForm] DecryptRequest request)
    {
        var validationError = ValidateFileAndPassword(request.File, request.Password);
        if (validationError != null)
        {
            return validationError;
        }

        byte[] encryptedData = await ReadFileBytesAsync(request.File!);
        var service = _resolver.GetServiceFromEncryptedFile(encryptedData);
        byte[] decrypted = service.Decrypt(encryptedData, request.Password!);

        string originalName = Path.GetFileName(request.File!.FileName);
        string downloadName = originalName.EndsWith(".enc", StringComparison.OrdinalIgnoreCase)
            ? originalName[..^4]
            : $"{originalName}.dec";

        if (string.IsNullOrEmpty(downloadName))
        {
            downloadName = "decrypted";
        }

        return File(decrypted, "application/octet-stream", downloadName);
    }

    [HttpPost("compare")]
    public async Task<IActionResult> Compare([FromForm] CompareRequest request)
    {
        var validationError = ValidateFileAndPassword(request.File, request.Password);
        if (validationError != null)
        {
            return validationError;
        }

        byte[] data = await ReadFileBytesAsync(request.File!);
        CompareResult result = _benchmarkService.Compare(data, request.Password!);
        return Ok(result);
    }

    [HttpPost("verify")]
    public async Task<IActionResult> Verify([FromForm] VerifyRequest request)
    {
        var originalError = ValidateFile(request.OriginalFile, "OriginalFile");
        if (originalError != null)
        {
            return originalError;
        }

        var decryptedError = ValidateFile(request.DecryptedFile, "DecryptedFile");
        if (decryptedError != null)
        {
            return decryptedError;
        }

        byte[] originalData = await ReadFileBytesAsync(request.OriginalFile!);
        byte[] decryptedData = await ReadFileBytesAsync(request.DecryptedFile!);

        string originalSha256 = _hashService.ComputeSha256(originalData);
        string decryptedSha256 = _hashService.ComputeSha256(decryptedData);

        var result = new VerifyResult
        {
            OriginalSha256 = originalSha256,
            DecryptedSha256 = decryptedSha256,
            IsIdentical = string.Equals(originalSha256, decryptedSha256, StringComparison.Ordinal)
        };

        return Ok(result);
    }

    private IActionResult? ValidateFileAndPassword(IFormFile? file, string? password)
    {
        var fileError = ValidateFile(file, "File");
        if (fileError != null)
        {
            return fileError;
        }

        if (string.IsNullOrWhiteSpace(password))
        {
            return Problem(detail: "Password is required.", statusCode: StatusCodes.Status400BadRequest);
        }

        return null;
    }

    private IActionResult? ValidateFile(IFormFile? file, string fieldName)
    {
        if (file == null || file.Length == 0)
        {
            return Problem(detail: $"{fieldName} is required and cannot be empty.", statusCode: StatusCodes.Status400BadRequest);
        }

        long maxBytes = (long)_options.MaxFileSizeMb * 1024 * 1024;
        if (file.Length > maxBytes)
        {
            return Problem(detail: $"{fieldName} exceeds maximum allowed size of {_options.MaxFileSizeMb} MB.", statusCode: StatusCodes.Status400BadRequest);
        }

        return null;
    }

    private static async Task<byte[]> ReadFileBytesAsync(IFormFile file)
    {
        using var memoryStream = new MemoryStream();
        await file.CopyToAsync(memoryStream);
        return memoryStream.ToArray();
    }
}
