using System.Security.Cryptography;
using Microsoft.Extensions.Options;
using SecureFileApi.Interfaces;
using SecureFileApi.Models.Enums;
using SecureFileApi.Options;

namespace SecureFileApi.Services;

public class DesService : SymmetricCryptoService
{
    public override AlgorithmType Algorithm => AlgorithmType.DES;
    protected override int KeySize => 8;
    protected override int IvSize => 8;
    protected override int BlockSize => 8;

    public DesService(IKeyDerivationService keyDerivationService, IOptions<CryptoOptions> options)
        : base(keyDerivationService, options)
    {
    }

    protected override SymmetricAlgorithm CreateAlgorithm() => DES.Create();
}
