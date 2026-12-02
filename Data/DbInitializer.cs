using CarniExpress.Auth.Models;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;

namespace CarniExpress.Auth.Data;

/// <summary>
/// Crea el esquema y carga los datos iniciales (categorías, productos,
/// usuarios de los tres roles y pedidos de demostración).
/// Es idempotente: se puede ejecutar en cada arranque.
/// </summary>
public static class DbInitializer
{
    public static async Task InitializeAsync(IServiceProvider services)
    {
        using var scope = services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<CarniDbContext>();
        var hasher = scope.ServiceProvider.GetRequiredService<IPasswordHasher<Usuario>>();

        if (db.Database.IsNpgsql())
            await db.Database.MigrateAsync();
        else
            await db.Database.EnsureCreatedAsync();

        await SeedCatalogoAsync(db);
        await SeedUsuariosAsync(db, hasher);
        await SeedPedidosDemoAsync(db);
    }

    private static async Task SeedCatalogoAsync(CarniDbContext db)
    {
        var definiciones = new[]
        {
            // Nombre, descripción, categoría, precio por kg, existencia kg, imagen
            ("Bistec de res", "Corte de res ideal para asar o preparar a la plancha. Se vende por kilogramo.", "Res", 210.00m, 25m, "/productos/res.svg"),
            ("Costilla de res", "Costilla de res para horno, parrilla o guisados. Pieza jugosa y con buen sabor.", "Res", 180.00m, 0m, "/productos/res.svg"),
            ("Arrachera", "Arrachera marinada, suave y lista para la parrilla. Presentación por kilogramo.", "Res", 245.00m, 18m, "/productos/res.svg"),
            ("Carne molida de res", "Carne molida fresca de res, ideal para hamburguesas, albóndigas y guisados.", "Res", 165.00m, 30m, "/productos/res.svg"),
            ("Pechuga de pollo", "Pechuga de pollo fresca, sin hueso. Perfecta para plancha, horno o ensaladas.", "Pollo", 135.00m, 22m, "/productos/pollo.svg"),
            ("Muslo de pollo", "Muslo de pollo jugoso, ideal para rostizar o preparar al horno.", "Pollo", 95.00m, 20m, "/productos/pollo.svg"),
            ("Alitas de pollo", "Alitas de pollo frescas, listas para marinar y preparar al gusto.", "Pollo", 110.00m, 15m, "/productos/pollo.svg"),
            ("Chuleta de cerdo", "Chuleta de cerdo en corte grueso, ideal para parrilla o sartén.", "Cerdo", 145.00m, 16m, "/productos/cerdo.svg"),
            ("Pierna de cerdo", "Pierna de cerdo fresca para hornear, deshebrada o en tacos.", "Cerdo", 120.00m, 12m, "/productos/cerdo.svg"),
            ("Tocino ahumado", "Tocino ahumado en rebanadas, listo para desayunos y guisados.", "Cerdo", 160.00m, 10m, "/productos/cerdo.svg"),
            ("Salchicha de pavo", "Salchicha de pavo suave, ideal para comidas rápidas y lunch.", "Embutidos", 90.00m, 40m, "/productos/embutidos.svg"),
            ("Jamón de pierna", "Jamón de pierna rebanado, ideal para sándwiches y tablas.", "Embutidos", 150.00m, 14m, "/productos/embutidos.svg")
        };

        var categorias = definiciones.Select(d => d.Item3).Distinct().ToList();

        foreach (var nombre in categorias)
        {
            if (!await db.Categorias.AnyAsync(c => c.Nombre == nombre))
                db.Categorias.Add(new Categoria { Nombre = nombre });
        }

        await db.SaveChangesAsync();

        var mapaCategorias = await db.Categorias.ToDictionaryAsync(c => c.Nombre, c => c.Id);

        foreach (var d in definiciones)
        {
            if (await db.Productos.AnyAsync(p => p.Nombre == d.Item1))
                continue;

            db.Productos.Add(new Producto
            {
                Nombre = d.Item1,
                Descripcion = d.Item2,
                CategoriaId = mapaCategorias[d.Item3],
                PrecioPorKg = d.Item4,
                ExistenciaKg = d.Item5,
                ImagenUrl = d.Item6,
                Activo = true
            });
        }

        await db.SaveChangesAsync();
    }

    private static async Task SeedUsuariosAsync(CarniDbContext db, IPasswordHasher<Usuario> hasher)
    {
        var definiciones = new[]
        {
            ("Cliente Demo", "cliente@carniexpress.com", "5551234567", "Cliente123", "CLIENTE"),
            ("Empleado CarniExpress", "empleado@carniexpress.com", "5559876543", "Empleado123", "EMPLEADO"),
            ("Repartidor Demo", "repartidor@carniexpress.com", "5551112233", "Repartidor123", "REPARTIDOR"),
            ("Administrador", "admin@carniexpress.com", "5554445566", "Admin123", "ADMIN")
        };

        foreach (var d in definiciones)
        {
            if (await db.Usuarios.AnyAsync(u => u.Correo == d.Item2))
                continue;

            var usuario = new Usuario
            {
                Nombre = d.Item1,
                Correo = d.Item2,
                Telefono = d.Item3,
                Rol = d.Item5,
                Activo = true,
                FechaRegistro = DateTime.UtcNow
            };

            usuario.PasswordHash = hasher.HashPassword(usuario, d.Item4);
            db.Usuarios.Add(usuario);
        }

        await db.SaveChangesAsync();
    }

    private static async Task SeedPedidosDemoAsync(CarniDbContext db)
    {
        if (await db.Pedidos.AnyAsync())
            return;

        var cliente = await db.Usuarios.FirstOrDefaultAsync(u => u.Correo == "cliente@carniexpress.com");
        var repartidor = await db.Usuarios.FirstOrDefaultAsync(u => u.Correo == "repartidor@carniexpress.com");

        if (cliente == null || repartidor == null)
            return;

        var bistec = await db.Productos.FirstOrDefaultAsync(p => p.Nombre == "Bistec de res");
        var pechuga = await db.Productos.FirstOrDefaultAsync(p => p.Nombre == "Pechuga de pollo");
        var chuleta = await db.Productos.FirstOrDefaultAsync(p => p.Nombre == "Chuleta de cerdo");

        if (bistec == null || pechuga == null || chuleta == null)
            return;

        var ahora = DateTime.UtcNow;

        var recibido = new Pedido
        {
            ClienteId = cliente.Id,
            CreadoUtc = ahora.AddMinutes(-35),
            Estado = "RECIBIDO",
            MetodoPago = "EFECTIVO",
            Telefono = "5551234567",
            Referencia = "Casa blanca con portón negro, frente al parque",
            Latitud = 19.4326000m,
            Longitud = -99.1332000m
        };
        recibido.Detalles.Add(Detalle(bistec, 1.5m));
        recibido.Detalles.Add(Detalle(pechuga, 2m));
        recibido.Total = recibido.Detalles.Sum(d => d.Subtotal);
        recibido.Eventos.Add(new PedidoEvento { Estado = "RECIBIDO", FechaUtc = recibido.CreadoUtc });

        var enRuta = new Pedido
        {
            ClienteId = cliente.Id,
            CreadoUtc = ahora.AddHours(-2),
            Estado = "RUTA",
            MetodoPago = "TRANSFERENCIA",
            TransferenciaVerificada = true,
            Telefono = "5551234567",
            Referencia = "Edificio color arena, departamento 4B, timbre 2",
            Latitud = 19.4285000m,
            Longitud = -99.1278000m,
            RepartidorId = repartidor.Id,
            AsignadoUtc = ahora.AddMinutes(-50)
        };
        enRuta.Detalles.Add(Detalle(chuleta, 1m));
        enRuta.Detalles.Add(Detalle(bistec, 0.5m));
        enRuta.Total = enRuta.Detalles.Sum(d => d.Subtotal);
        enRuta.Eventos.Add(new PedidoEvento { Estado = "RECIBIDO", FechaUtc = enRuta.CreadoUtc });
        enRuta.Eventos.Add(new PedidoEvento { Estado = "PREPARACION", FechaUtc = ahora.AddHours(-1) });
        enRuta.Eventos.Add(new PedidoEvento { Estado = "RUTA", FechaUtc = ahora.AddMinutes(-40) });

        var entregado = new Pedido
        {
            ClienteId = cliente.Id,
            CreadoUtc = ahora.AddDays(-1),
            Estado = "ENTREGADO",
            MetodoPago = "EFECTIVO",
            EfectivoCobrado = true,
            Telefono = "5551234567",
            Referencia = "Casa de dos pisos, portón blanco",
            Latitud = 19.4350000m,
            Longitud = -99.1400000m,
            RepartidorId = repartidor.Id,
            AsignadoUtc = ahora.AddDays(-1).AddHours(1),
            EntregadoUtc = ahora.AddDays(-1).AddHours(3)
        };
        entregado.Detalles.Add(Detalle(pechuga, 1m));
        entregado.Total = entregado.Detalles.Sum(d => d.Subtotal);
        foreach (var estado in new[] { "RECIBIDO", "PREPARACION", "RUTA", "ENTREGADO" })
            entregado.Eventos.Add(new PedidoEvento { Estado = estado, FechaUtc = ahora.AddDays(-1).AddHours(Array.IndexOf(new[] { "RECIBIDO", "PREPARACION", "RUTA", "ENTREGADO" }, estado)) });

        db.Pedidos.AddRange(recibido, enRuta, entregado);

        if (!await db.TurnosRepartidor.AnyAsync(t => t.UsuarioId == repartidor.Id))
            db.TurnosRepartidor.Add(new TurnoRepartidor
            {
                UsuarioId = repartidor.Id,
                Activo = true,
                InicioUtc = ahora.AddHours(-4)
            });

        await db.SaveChangesAsync();
    }

    private static PedidoDetalle Detalle(Producto producto, decimal cantidadKg) => new()
    {
        ProductoId = producto.Id,
        Nombre = producto.Nombre,
        CantidadKg = cantidadKg,
        PrecioPorKg = producto.PrecioPorKg,
        Subtotal = decimal.Round(cantidadKg * producto.PrecioPorKg, 2, MidpointRounding.AwayFromZero)
    };
}
