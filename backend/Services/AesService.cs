using System.Security.Cryptography;
using Microsoft.Extensions.Options;
using SecureFileApi.Interfaces;
using SecureFileApi.Models.Enums;
using SecureFileApi.Options;

namespace SecureFileApi.Services;

public class AesService : SymmetricCryptoService
{
    public override AlgorithmType Algorithm => AlgorithmType.AES;
    protected override int KeySize => 32;
    protected override int IvSize => 16;
    protected override int BlockSize => 16;

    public AesService(IKeyDerivationService keyDerivationService, IOptions<CryptoOptions> options)
        : base(keyDerivationService, options)
    {
    }

    protected override SymmetricAlgorithm CreateAlgorithm() => Aes.Create();
}
