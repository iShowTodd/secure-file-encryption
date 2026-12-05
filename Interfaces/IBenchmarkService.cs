using SecureFileApi.Models.Responses;

namespace SecureFileApi.Interfaces;

public interface IBenchmarkService
{
    CompareResult Compare(byte[] data, string password);
}
