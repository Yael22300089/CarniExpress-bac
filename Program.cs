using CarniExpress.Auth.Data;
using CarniExpress.Auth.Models;
using CarniExpress.Auth.Services;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.HttpOverrides;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;

var builder = WebApplication.CreateBuilder(args);

// =====================================
// CONTROLADORES Y SWAGGER
// =====================================

builder.Services.AddControllers();
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen();

// =====================================
// BASE DE DATOS
// SQLite en desarrollo, PostgreSQL en producción
// =====================================

var connection = builder.Configuration.GetConnectionString("CarniExpress")
    ?? throw new InvalidOperationException(
        "Configura ConnectionStrings:CarniExpress (SQLite en desarrollo o PostgreSQL en producción)");

var usePostgres = connection.Contains("Host=", StringComparison.OrdinalIgnoreCase)
    || connection.StartsWith("postgres", StringComparison.OrdinalIgnoreCase)
    || connection.Contains("Server=", StringComparison.OrdinalIgnoreCase);

builder.Services.AddDbContext<CarniDbContext>(options =>
{
    if (usePostgres)
        options.UseNpgsql(connection);
    else
        options.UseSqlite(connection);
});

// =====================================
// SERVICIOS
// =====================================

builder.Services.AddScoped<IPasswordHasher<Usuario>, PasswordHasher<Usuario>>();
builder.Services.AddScoped<JwtService>();
builder.Services.AddScoped<PushService>();

// =====================================
// CONFIGURACIÓN JWT
// =====================================

var key = builder.Configuration["Jwt:Key"]
    ?? throw new InvalidOperationException(
        "Configura Jwt:Key con user-secrets o la variable de entorno Jwt__Key");

if (Encoding.UTF8.GetByteCount(key) < 32)
    throw new InvalidOperationException("La clave JWT debe tener al menos 32 bytes");

var issuer = builder.Configuration["Jwt:Issuer"] ?? "CarniExpress";
var audience = builder.Configuration["Jwt:Audience"] ?? "CarniExpress-Frontend";
var minutes = int.TryParse(builder.Configuration["Jwt:Minutes"], out var m) ? m : 480;

builder.Services
    .AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer(options =>
    {
        options.TokenValidationParameters = new TokenValidationParameters
        {
            ValidateIssuer = true,
            ValidIssuer = issuer,
            ValidateAudience = true,
            ValidAudience = audience,
            ValidateLifetime = true,
            ValidateIssuerSigningKey = true,
            IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(key)),
            ClockSkew = TimeSpan.Zero,
            NameClaimType = ClaimTypes.NameIdentifier,
            RoleClaimType = ClaimTypes.Role
        };

        options.Events = new JwtBearerEvents
        {
            OnTokenValidated = async context =>
            {
                var jti = context.Principal?.FindFirst(JwtRegisteredClaimNames.Jti)?.Value
                    ?? context.Principal?.FindFirst("jti")?.Value;

                var userId = context.Principal?.FindFirst(ClaimTypes.NameIdentifier)?.Value;

                if (string.IsNullOrWhiteSpace(jti) || !int.TryParse(userId, out var id))
                {
                    context.Fail("Token inválido");
                    return;
                }

                var db = context.HttpContext.RequestServices.GetRequiredService<CarniDbContext>();

                var revocado = await db.TokensRevocados.AnyAsync(t => t.Jti == jti);
                var activo = await db.Usuarios.AnyAsync(u => u.Id == id && u.Activo);

                if (revocado || !activo)
                    context.Fail("La sesión no es válida");
            }
        };
    });

builder.Services.AddAuthorization();

// =====================================
// CORS
// =====================================

var origins = (builder.Configuration["Cors:Origins"] ?? "http://localhost:5173")
    .Split(',', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries);

builder.Services.AddCors(options =>
{
    options.AddPolicy("Frontend", policy =>
    {
        if (origins.Contains("*"))
            policy.AllowAnyOrigin().AllowAnyHeader().AllowAnyMethod();
        else
            policy.WithOrigins(origins).AllowAnyHeader().AllowAnyMethod();
    });
});

// =====================================
// APLICACIÓN
// =====================================

var app = builder.Build();

app.UseForwardedHeaders(new ForwardedHeadersOptions
{
    ForwardedHeaders = ForwardedHeaders.XForwardedFor | ForwardedHeaders.XForwardedProto
});

app.UseSwagger();
app.UseSwaggerUI();

app.UseCors("Frontend");
app.UseAuthentication();
app.UseAuthorization();

app.MapControllers();

app.MapGet("/", () => Results.Ok(new
{
    aplicacion = "CarniExpress API",
    estado = "ok",
    version = "1.0.0",
    documentacion = "/swagger"
}));

app.MapGet("/health", () => Results.Ok(new
{
    status = "healthy",
    utc = DateTime.UtcNow
}));

// Migraciones y datos iniciales
await DbInitializer.InitializeAsync(app.Services);

app.Run();

public partial class Program;
