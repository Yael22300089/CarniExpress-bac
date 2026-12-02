using CarniExpress.Auth.Data;
using CarniExpress.Auth.Models;
using CarniExpress.Auth.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using System.Data;
using System.Security.Claims;

namespace CarniExpress.Auth.Controllers;

[ApiController]
[Route("api/pedidos")]
[Authorize]
public class PedidosController(CarniDbContext db, PushService push) : ControllerBase
{
    private static readonly string[] Estados = ["RECIBIDO", "PREPARACION", "RUTA", "ENTREGADO"];

    private int Uid => int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);

    private static string Folio(int id) => $"#{id:D4}";

    private static string Etiqueta(string estado) => estado switch
    {
        "RECIBIDO" => "recibido",
        "PREPARACION" => "en preparación",
        "RUTA" => "en ruta",
        "ENTREGADO" => "entregado",
        _ => estado.ToLowerInvariant()
    };

    private static object Vista(Pedido p) => new
    {
        p.Id,
        folio = Folio(p.Id),
        p.ClienteId,
        cliente = p.Cliente?.Nombre,
        p.CreadoUtc,
        p.Estado,
        p.Total,
        p.MetodoPago,
        p.TransferenciaVerificada,
        p.EfectivoCobrado,
        p.EntregadoUtc,
        p.Latitud,
        p.Longitud,
        p.Referencia,
        p.Telefono,
        p.RepartidorId,
        repartidor = p.Repartidor?.Nombre,
        p.AsignadoUtc,
        detalles = p.Detalles.Select(d => new
        {
            d.ProductoId,
            d.Nombre,
            d.CantidadKg,
            d.PrecioPorKg,
            d.Subtotal
        }),
        eventos = p.Eventos.OrderBy(e => e.FechaUtc).Select(e => new { e.Estado, e.FechaUtc })
    };

    private IQueryable<Pedido> Base() => db.Pedidos
        .AsNoTracking()
        .Include(x => x.Cliente)
        .Include(x => x.Repartidor)
        .Include(x => x.Detalles)
        .Include(x => x.Eventos);

    private async Task<Pedido?> Obtener(int id) => await db.Pedidos
        .Include(x => x.Cliente)
        .Include(x => x.Repartidor)
        .Include(x => x.Detalles)
        .Include(x => x.Eventos)
        .FirstOrDefaultAsync(x => x.Id == id);

    // =====================================
    // HU-013 a HU-018: CREAR PEDIDO
    // =====================================

    [HttpPost]
    [Authorize(Roles = "CLIENTE")]
    public async Task<IActionResult> Crear(CrearPedidoRequest request)
    {
        if (!System.Text.RegularExpressions.Regex.IsMatch(request.Telefono ?? "", @"^\d{10}$"))
            return BadRequest(new { mensaje = "El teléfono debe tener 10 dígitos" });

        var tieneGps = request.Latitud.HasValue && request.Longitud.HasValue;

        if (request.Latitud.HasValue != request.Longitud.HasValue ||
            (tieneGps && (request.Latitud!.Value < -90 || request.Latitud > 90 ||
                          request.Longitud!.Value < -180 || request.Longitud > 180)))
            return BadRequest(new { mensaje = "Coordenadas inválidas" });

        if (!tieneGps && string.IsNullOrWhiteSpace(request.Referencia))
            return BadRequest(new { mensaje = "Ingresa una referencia de domicilio" });

        if ((request.Referencia ?? "").Length > 500)
            return BadRequest(new { mensaje = "La referencia es demasiado larga" });

        if (request.MetodoPago != "EFECTIVO" && request.MetodoPago != "TRANSFERENCIA")
            return BadRequest(new { mensaje = "Selecciona un método de pago válido" });

        await using var tx = await db.Database.BeginTransactionAsync(IsolationLevel.Serializable);

        var items = await db.CarritoItems
            .Include(x => x.Producto)
            .Where(x => x.Carrito.UsuarioId == Uid)
            .ToListAsync();

        if (items.Count == 0)
            return BadRequest(new { mensaje = "Tu carrito está vacío" });

        foreach (var item in items)
        {
            if (!item.Producto.Activo || item.Producto.ExistenciaKg < item.CantidadKg)
                return BadRequest(new { mensaje = $"Sin existencias suficientes de {item.Producto.Nombre}" });
        }

        var pedido = new Pedido
        {
            ClienteId = Uid,
            Latitud = request.Latitud,
            Longitud = request.Longitud,
            Referencia = (request.Referencia ?? "").Trim(),
            Telefono = request.Telefono!,
            MetodoPago = request.MetodoPago,
            Estado = "RECIBIDO",
            CreadoUtc = DateTime.UtcNow
        };

        foreach (var item in items)
        {
            var subtotal = decimal.Round(
                item.CantidadKg * item.Producto.PrecioPorKg, 2, MidpointRounding.AwayFromZero);

            pedido.Detalles.Add(new PedidoDetalle
            {
                ProductoId = item.ProductoId,
                Nombre = item.Producto.Nombre,
                CantidadKg = item.CantidadKg,
                PrecioPorKg = item.Producto.PrecioPorKg,
                Subtotal = subtotal
            });

            pedido.Total += subtotal;
            item.Producto.ExistenciaKg -= item.CantidadKg;
        }

        pedido.Eventos.Add(new PedidoEvento { Estado = "RECIBIDO", FechaUtc = DateTime.UtcNow });

        db.Pedidos.Add(pedido);
        db.CarritoItems.RemoveRange(items);
        await db.SaveChangesAsync();
        await tx.CommitAsync();

        return StatusCode(201, new
        {
            pedido.Id,
            folio = Folio(pedido.Id),
            pedido.Total,
            pedido.MetodoPago,
            pedido.Estado
        });
    }

    // =====================================
    // HU-019: PEDIDOS DEL CLIENTE
    // =====================================

    [HttpGet("mios")]
    [Authorize(Roles = "CLIENTE")]
    public async Task<IActionResult> Mios()
    {
        var pedidos = await Base()
            .Where(p => p.ClienteId == Uid)
            .OrderByDescending(p => p.Id)
            .ToListAsync();

        return Ok(pedidos.Select(Vista));
    }

    // =====================================
    // HU-019 / HU-026: DETALLE Y SEGUIMIENTO
    // =====================================

    [HttpGet("{id:int}")]
    public async Task<IActionResult> Detalle(int id)
    {
        var pedido = await Base().FirstOrDefaultAsync(x => x.Id == id);

        if (pedido == null)
            return NotFound(new { mensaje = "Pedido no encontrado" });

        if (User.IsInRole("CLIENTE") && pedido.ClienteId != Uid)
            return Forbid();

        if (User.IsInRole("REPARTIDOR") && pedido.RepartidorId != Uid)
            return Forbid();

        if (!User.IsInRole("CLIENTE") && !User.IsInRole("REPARTIDOR") &&
            !User.IsInRole("EMPLEADO") && !User.IsInRole("ADMIN"))
            return Forbid();

        return Ok(Vista(pedido));
    }

    // =====================================
    // HU-021 / HU-022: DASHBOARD DEL EMPLEADO
    // =====================================

    [HttpGet("dashboard")]
    [Authorize(Roles = "EMPLEADO,ADMIN")]
    public async Task<IActionResult> Dashboard([FromQuery] string? estado)
    {
        if (estado != null && !Estados.Contains(estado))
            return BadRequest(new { mensaje = "Filtro inválido" });

        var todos = await Base().OrderByDescending(p => p.Id).ToListAsync();

        return Ok(new
        {
            contadores = Estados.ToDictionary(e => e, e => todos.Count(p => p.Estado == e)),
            pedidos = todos.Where(p => estado == null || p.Estado == estado).Select(Vista)
        });
    }

    // =====================================
    // HU-023: ACTUALIZAR ESTADO
    // =====================================

    [HttpPatch("{id:int}/estado")]
    [Authorize(Roles = "EMPLEADO,ADMIN")]
    public async Task<IActionResult> Estado(int id, EstadoRequest request)
    {
        await using var tx = await db.Database.BeginTransactionAsync(IsolationLevel.Serializable);

        var pedido = await Obtener(id);
        if (pedido == null)
            return NotFound(new { mensaje = "Pedido no encontrado" });

        var actual = Array.IndexOf(Estados, pedido.Estado);
        var nuevo = Array.IndexOf(Estados, request.Estado);

        if (nuevo < 0)
            return BadRequest(new { mensaje = "Estado inválido" });

        if (nuevo == actual)
            return Ok(Vista(pedido));

        if (nuevo == 3)
            return BadRequest(new { mensaje = "La entrega debe confirmarla el repartidor" });

        if (nuevo > actual + 1)
            return BadRequest(new { mensaje = "No puedes saltar etapas" });

        if (nuevo < actual && !request.ConfirmarRetroceso)
            return BadRequest(new { mensaje = "Confirma el retroceso antes de continuar" });

        if (nuevo == 2)
        {
            if (!pedido.RepartidorId.HasValue)
                return BadRequest(new { mensaje = "Asigna un repartidor antes de continuar" });

            if (pedido.MetodoPago == "TRANSFERENCIA" && !pedido.TransferenciaVerificada)
                return BadRequest(new { mensaje = "Verifica la transferencia antes de continuar" });
        }

        pedido.Estado = request.Estado;
        pedido.Eventos.Add(new PedidoEvento { Estado = pedido.Estado, FechaUtc = DateTime.UtcNow });

        await db.SaveChangesAsync();
        await tx.CommitAsync();

        await push.NotificarAsync(
            pedido.ClienteId,
            $"Pedido {Folio(pedido.Id)}",
            $"Tu pedido está {Etiqueta(pedido.Estado)}.",
            $"/pedidos/{pedido.Id}");

        return Ok(Vista(pedido));
    }

    // =====================================
    // HU-024: REPARTIDORES Y ASIGNACIÓN
    // =====================================

    [HttpGet("repartidores")]
    [Authorize(Roles = "EMPLEADO,ADMIN")]
    public async Task<IActionResult> Repartidores()
    {
        return Ok(await db.TurnosRepartidor
            .Where(t => t.Activo && t.Usuario.Activo && t.Usuario.Rol == "REPARTIDOR")
            .Select(t => new { t.UsuarioId, t.Usuario.Nombre })
            .ToListAsync());
    }

    [HttpPatch("{id:int}/repartidor")]
    [Authorize(Roles = "EMPLEADO,ADMIN")]
    public async Task<IActionResult> Asignar(int id, RepartidorRequest request)
    {
        var pedido = await Obtener(id);

        if (pedido == null)
            return NotFound(new { mensaje = "Pedido no encontrado" });

        if (pedido.Estado == "ENTREGADO")
            return BadRequest(new { mensaje = "El pedido ya fue entregado" });

        var disponible = await db.TurnosRepartidor.AnyAsync(t =>
            t.UsuarioId == request.RepartidorId && t.Activo &&
            t.Usuario.Activo && t.Usuario.Rol == "REPARTIDOR");

        if (!disponible)
            return BadRequest(new { mensaje = "El repartidor no tiene un turno activo" });

        pedido.RepartidorId = request.RepartidorId;
        pedido.AsignadoUtc = DateTime.UtcNow;
        await db.SaveChangesAsync();

        await push.NotificarAsync(
            request.RepartidorId,
            $"Nuevo pedido {Folio(pedido.Id)}",
            $"Se te asignó una entrega en {pedido.Referencia}.",
            $"/entregas/{pedido.Id}");

        return Ok(new { mensaje = "Repartidor asignado correctamente" });
    }

    // =====================================
    // HU-025: VERIFICAR TRANSFERENCIA
    // =====================================

    [HttpPatch("{id:int}/verificar-transferencia")]
    [Authorize(Roles = "EMPLEADO,ADMIN")]
    public async Task<IActionResult> VerificarTransferencia(int id)
    {
        var pedido = await Obtener(id);

        if (pedido == null)
            return NotFound(new { mensaje = "Pedido no encontrado" });

        if (pedido.MetodoPago != "TRANSFERENCIA")
            return BadRequest(new { mensaje = "Este pedido no es por transferencia" });

        pedido.TransferenciaVerificada = true;
        await db.SaveChangesAsync();

        await push.NotificarAsync(
            pedido.ClienteId,
            $"Pedido {Folio(pedido.Id)}",
            "Tu transferencia fue verificada.",
            $"/pedidos/{pedido.Id}");

        return Ok(new { mensaje = "Transferencia verificada" });
    }

    // =====================================
    // HU-026 a HU-028: ENTREGAS DEL REPARTIDOR
    // =====================================

    [HttpGet("entregas")]
    [Authorize(Roles = "REPARTIDOR")]
    public async Task<IActionResult> Entregas()
    {
        var pedidos = await Base()
            .Where(p => p.RepartidorId == Uid && p.Estado != "ENTREGADO")
            .OrderBy(p => p.AsignadoUtc)
            .ToListAsync();

        return Ok(pedidos.Select(Vista));
    }

    [HttpPatch("{id:int}/entregar")]
    [Authorize(Roles = "REPARTIDOR")]
    public async Task<IActionResult> Entregar(int id, EntregaRequest request)
    {
        await using var tx = await db.Database.BeginTransactionAsync(IsolationLevel.Serializable);

        var pedido = await Obtener(id);

        if (pedido == null)
            return NotFound(new { mensaje = "Pedido no encontrado" });

        if (pedido.RepartidorId != Uid)
            return Forbid();

        if (pedido.Estado != "RUTA")
            return BadRequest(new { mensaje = "El pedido debe estar en ruta" });

        if (pedido.MetodoPago == "EFECTIVO" && !request.EfectivoCobrado)
            return BadRequest(new { mensaje = "Confirma el cobro en efectivo" });

        if (pedido.MetodoPago == "TRANSFERENCIA" && !pedido.TransferenciaVerificada)
            return BadRequest(new { mensaje = "La transferencia no ha sido verificada" });

        pedido.EfectivoCobrado = pedido.MetodoPago == "EFECTIVO";
        pedido.Estado = "ENTREGADO";
        pedido.EntregadoUtc = DateTime.UtcNow;
        pedido.Eventos.Add(new PedidoEvento { Estado = "ENTREGADO", FechaUtc = DateTime.UtcNow });

        await db.SaveChangesAsync();
        await tx.CommitAsync();

        await push.NotificarAsync(
            pedido.ClienteId,
            $"Pedido {Folio(pedido.Id)} entregado",
            "Tu pedido fue entregado. ¡Gracias por tu compra!",
            $"/pedidos/{pedido.Id}");

        return Ok(Vista(pedido));
    }

    [HttpGet("turno")]
    [Authorize(Roles = "REPARTIDOR")]
    public async Task<IActionResult> MiTurno()
    {
        return Ok(new
        {
            activo = await db.TurnosRepartidor.AnyAsync(t => t.UsuarioId == Uid && t.Activo)
        });
    }

    [HttpPatch("turno")]
    [Authorize(Roles = "REPARTIDOR")]
    public async Task<IActionResult> Turno([FromBody] bool activo)
    {
        var turno = await db.TurnosRepartidor.FindAsync(Uid);

        if (turno == null)
        {
            turno = new TurnoRepartidor { UsuarioId = Uid };
            db.TurnosRepartidor.Add(turno);
        }

        turno.Activo = activo;
        if (activo)
            turno.InicioUtc = DateTime.UtcNow;

        await db.SaveChangesAsync();
        return Ok(new { turno.Activo });
    }

    // =====================================
    // HU-020: SUSCRIPCIÓN A NOTIFICACIONES
    // =====================================

    [HttpPost("push/suscripcion")]
    public async Task<IActionResult> Suscribir(PushRequest request)
    {
        if (!Uri.TryCreate(request.Endpoint, UriKind.Absolute, out var uri) ||
            uri.Scheme != "https" ||
            string.IsNullOrEmpty(request.P256dh) ||
            string.IsNullOrEmpty(request.Auth))
            return BadRequest(new { mensaje = "Suscripción inválida" });

        var suscripcion = await db.SuscripcionesPush
            .FirstOrDefaultAsync(x => x.Endpoint == request.Endpoint);

        if (suscripcion == null)
        {
            suscripcion = new SuscripcionPush { Endpoint = request.Endpoint };
            db.SuscripcionesPush.Add(suscripcion);
        }

        suscripcion.UsuarioId = Uid;
        suscripcion.P256dh = request.P256dh;
        suscripcion.Auth = request.Auth;

        await db.SaveChangesAsync();
        return Ok(new { mensaje = "Suscripción registrada" });
    }
}
