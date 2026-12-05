using Microsoft.AspNetCore.Http.Features;
using SecureFileApi.Interfaces;
using SecureFileApi.Middleware;
using SecureFileApi.Options;
using SecureFileApi.Services;

var builder = WebApplication.CreateBuilder(args);

var cryptoOptions = builder.Configuration.GetSection("Crypto").Get<CryptoOptions>() ?? new CryptoOptions();
long maxFileSizeBytes = (long)cryptoOptions.MaxFileSizeMb * 1024 * 1024;

builder.Services.Configure<CryptoOptions>(builder.Configuration.GetSection("Crypto"));

builder.WebHost.ConfigureKestrel(options =>
{
    options.Limits.MaxRequestBodySize = maxFileSizeBytes;
});

builder.Services.Configure<FormOptions>(options =>
{
    options.MultipartBodyLengthLimit = maxFileSizeBytes;
});

builder.Services.AddControllers();
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen();

builder.Services.AddExceptionHandler<GlobalExceptionHandler>();
builder.Services.AddProblemDetails();

builder.Services.AddScoped<IHashService, HashService>();
builder.Services.AddScoped<IKeyDerivationService, KeyDerivationService>();
builder.Services.AddScoped<ICryptoService, AesService>();
builder.Services.AddScoped<ICryptoService, DesService>();
builder.Services.AddScoped<CryptoServiceResolver>();
builder.Services.AddScoped<IBenchmarkService, BenchmarkService>();

builder.Services.AddCors(options =>
{
    options.AddPolicy("DevCors", policy =>
    {
        policy.AllowAnyOrigin()
              .AllowAnyHeader()
              .AllowAnyMethod();
    });
});

var app = builder.Build();

app.UseExceptionHandler();

if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI();
    app.UseCors("DevCors");
}

app.MapControllers();

app.Run();
