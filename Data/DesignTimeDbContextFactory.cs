using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Design;

namespace CarniExpress.Auth.Data;

/// <summary>
/// Permite generar migraciones para PostgreSQL con `dotnet ef migrations add`.
/// La cadena es solo de diseño; nunca se usa en ejecución.
/// </summary>
public class DesignTimeDbContextFactory : IDesignTimeDbContextFactory<CarniDbContext>
{
    public CarniDbContext CreateDbContext(string[] args)
    {
        var options = new DbContextOptionsBuilder<CarniDbContext>()
            .UseNpgsql("Host=localhost;Port=5432;Database=carniexpress;Username=postgres;Password=postgres")
            .Options;

        return new CarniDbContext(options);
    }
}
