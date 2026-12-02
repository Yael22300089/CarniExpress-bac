using CarniExpress.Auth.Models;
using Microsoft.EntityFrameworkCore;

namespace CarniExpress.Auth.Data;

public class CarniDbContext(DbContextOptions<CarniDbContext> options) : DbContext(options)
{
    public DbSet<Categoria> Categorias => Set<Categoria>();
    public DbSet<Producto> Productos => Set<Producto>();
    public DbSet<Carrito> Carritos => Set<Carrito>();
    public DbSet<CarritoItem> CarritoItems => Set<CarritoItem>();
    public DbSet<Usuario> Usuarios => Set<Usuario>();
    public DbSet<TokenRevocado> TokensRevocados => Set<TokenRevocado>();
    public DbSet<Pedido> Pedidos => Set<Pedido>();
    public DbSet<PedidoDetalle> PedidoDetalles => Set<PedidoDetalle>();
    public DbSet<PedidoEvento> PedidoEventos => Set<PedidoEvento>();
    public DbSet<TurnoRepartidor> TurnosRepartidor => Set<TurnoRepartidor>();
    public DbSet<SuscripcionPush> SuscripcionesPush => Set<SuscripcionPush>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<Pedido>(e =>
        {
            e.ToTable("Pedidos");
            e.HasKey(x => x.Id);
            e.Property(x => x.Total).HasPrecision(12, 2);
            e.Property(x => x.Latitud).HasPrecision(10, 7);
            e.Property(x => x.Longitud).HasPrecision(10, 7);
            e.Property(x => x.Estado).HasMaxLength(20);
            e.Property(x => x.MetodoPago).HasMaxLength(20);
            e.Property(x => x.Referencia).HasMaxLength(500);
            e.Property(x => x.Telefono).HasMaxLength(10);
            e.HasOne(x => x.Cliente).WithMany().HasForeignKey(x => x.ClienteId).OnDelete(DeleteBehavior.Restrict);
            e.HasOne(x => x.Repartidor).WithMany().HasForeignKey(x => x.RepartidorId).OnDelete(DeleteBehavior.Restrict);
        });

        modelBuilder.Entity<PedidoDetalle>(e =>
        {
            e.ToTable("PedidoDetalles");
            e.HasKey(x => x.Id);
            e.Property(x => x.CantidadKg).HasPrecision(12, 2);
            e.Property(x => x.PrecioPorKg).HasPrecision(12, 2);
            e.Property(x => x.Subtotal).HasPrecision(12, 2);
            e.HasOne(x => x.Pedido).WithMany(x => x.Detalles).HasForeignKey(x => x.PedidoId);
        });

        modelBuilder.Entity<PedidoEvento>(e =>
        {
            e.ToTable("PedidoEventos");
            e.HasKey(x => x.Id);
            e.HasOne(x => x.Pedido).WithMany(x => x.Eventos).HasForeignKey(x => x.PedidoId);
        });

        modelBuilder.Entity<TurnoRepartidor>(e =>
        {
            e.ToTable("TurnosRepartidor");
            e.HasKey(x => x.UsuarioId);
            e.HasOne(x => x.Usuario).WithMany().HasForeignKey(x => x.UsuarioId);
        });

        modelBuilder.Entity<SuscripcionPush>(e =>
        {
            e.ToTable("SuscripcionesPush");
            e.HasKey(x => x.Id);
            e.Property(x => x.Endpoint).HasMaxLength(450);
            e.HasIndex(x => x.Endpoint).IsUnique();
        });

        modelBuilder.Entity<Categoria>(e =>
        {
            e.ToTable("Categorias");
            e.HasKey(x => x.Id);
            e.Property(x => x.Nombre).HasMaxLength(50).IsRequired();
            e.HasIndex(x => x.Nombre).IsUnique();
        });

        modelBuilder.Entity<Producto>(e =>
        {
            e.ToTable("Productos");
            e.HasKey(x => x.Id);
            e.Property(x => x.Nombre).HasMaxLength(120).IsRequired();
            e.Property(x => x.Descripcion).HasMaxLength(1000).IsRequired();
            e.Property(x => x.ImagenUrl).HasMaxLength(500).IsRequired();
            e.Property(x => x.PrecioPorKg).HasPrecision(12, 2);
            e.Property(x => x.ExistenciaKg).HasPrecision(12, 2);
            e.HasOne(x => x.Categoria).WithMany(x => x.Productos)
                .HasForeignKey(x => x.CategoriaId).OnDelete(DeleteBehavior.Restrict);
        });

        modelBuilder.Entity<Carrito>(e =>
        {
            e.ToTable("Carritos");
            e.HasKey(x => x.Id);
            e.HasIndex(x => x.UsuarioId).IsUnique();
            e.HasOne(x => x.Usuario).WithMany().HasForeignKey(x => x.UsuarioId).OnDelete(DeleteBehavior.Cascade);
        });

        modelBuilder.Entity<CarritoItem>(e =>
        {
            e.ToTable("CarritoItems");
            e.HasKey(x => x.Id);
            e.Property(x => x.CantidadKg).HasPrecision(12, 2);
            e.Property(x => x.PrecioPorKg).HasPrecision(12, 2);
            e.HasIndex(x => new { x.CarritoId, x.ProductoId }).IsUnique();
            e.HasOne(x => x.Carrito).WithMany(x => x.Items)
                .HasForeignKey(x => x.CarritoId).OnDelete(DeleteBehavior.Cascade);
            e.HasOne(x => x.Producto).WithMany()
                .HasForeignKey(x => x.ProductoId).OnDelete(DeleteBehavior.Restrict);
        });

        modelBuilder.Entity<Usuario>(e =>
        {
            e.ToTable("Usuarios");
            e.HasKey(x => x.Id);
            e.Property(x => x.Id).ValueGeneratedOnAdd();
            e.Property(x => x.Nombre).HasMaxLength(120).IsRequired();
            e.Property(x => x.Correo).HasMaxLength(256).IsRequired();
            e.HasIndex(x => x.Correo).IsUnique();
            e.Property(x => x.Telefono).HasMaxLength(10).IsRequired();
            e.Property(x => x.PasswordHash).IsRequired();
            e.Property(x => x.Rol).HasMaxLength(20).IsRequired();
        });

        modelBuilder.Entity<TokenRevocado>(e =>
        {
            e.ToTable("TokensRevocados");
            e.HasKey(x => x.Jti);
            e.Property(x => x.Jti).HasMaxLength(100);
        });
    }
}
