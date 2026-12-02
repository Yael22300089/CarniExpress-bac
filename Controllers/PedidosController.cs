using CarniExpress.Auth.Data;
using CarniExpress.Auth.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using System.Security.Claims;
using System.Data;
namespace CarniExpress.Auth.Controllers;
[ApiController][Route("api/pedidos")][Authorize]
public class PedidosController(CarniDbContext db):ControllerBase {
 int Uid=>int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
 static readonly string[] Estados=["RECIBIDO","PREPARACION","RUTA","ENTREGADO"];
 static string Folio(int id)=>$"#{id:D4}";
 static object Vista(Pedido p)=>new {p.Id,folio=Folio(p.Id),p.ClienteId,cliente=p.Cliente?.Nombre,p.CreadoUtc,p.Estado,p.Total,p.MetodoPago,p.TransferenciaVerificada,p.EfectivoCobrado,p.EntregadoUtc,p.Latitud,p.Longitud,p.Referencia,p.Telefono,p.RepartidorId,repartidor=p.Repartidor?.Nombre,p.AsignadoUtc,detalles=p.Detalles.Select(d=>new{d.ProductoId,d.Nombre,d.CantidadKg,d.PrecioPorKg,d.Subtotal}),eventos=p.Eventos.OrderBy(e=>e.FechaUtc).Select(e=>new{e.Estado,e.FechaUtc})};
 IQueryable<Pedido> Base()=>db.Pedidos.AsNoTracking().Include(x=>x.Cliente).Include(x=>x.Repartidor).Include(x=>x.Detalles).Include(x=>x.Eventos);
 async Task<Pedido?> Obtener(int id)=>await db.Pedidos.Include(x=>x.Cliente).Include(x=>x.Repartidor).Include(x=>x.Detalles).Include(x=>x.Eventos).FirstOrDefaultAsync(x=>x.Id==id);
 [HttpPost][Authorize(Roles="CLIENTE")]
 public async Task<IActionResult> Crear(CrearPedidoRequest r){
  if(!System.Text.RegularExpressions.Regex.IsMatch(r.Telefono??"",@"^\d{10}$"))return BadRequest(new{mensaje="El teléfono debe tener 10 dígitos"});
  bool gps=r.Latitud.HasValue&&r.Longitud.HasValue;
  if(r.Latitud.HasValue!=r.Longitud.HasValue || (gps&&(r.Latitud!.Value < -90 || r.Latitud > 90 || r.Longitud < -180 || r.Longitud > 180)))return BadRequest(new{mensaje="Coordenadas inválidas"});
  if(!gps&&string.IsNullOrWhiteSpace(r.Referencia))return BadRequest(new{mensaje="Ingresa una referencia de domicilio"});
  if((r.Referencia??"").Length>500)return BadRequest(new{mensaje="Referencia demasiado larga"});
  if(r.MetodoPago!="EFECTIVO"&&r.MetodoPago!="TRANSFERENCIA")return BadRequest(new{mensaje="Selecciona un método de pago"});
  await using var tx=await db.Database.BeginTransactionAsync(IsolationLevel.Serializable);
  var items=await db.CarritoItems.Include(x=>x.Producto).Where(x=>x.Carrito.UsuarioId==Uid).ToListAsync();
  if(items.Count==0)return BadRequest(new{mensaje="Tu carrito está vacío"});
  foreach(var i in items)if(!i.Producto.Activo||i.Producto.ExistenciaKg<i.CantidadKg)return BadRequest(new{mensaje=$"Sin existencias suficientes de {i.Producto.Nombre}"});
  var p=new Pedido{ClienteId=Uid,Latitud=r.Latitud,Longitud=r.Longitud,Referencia=(r.Referencia??"").Trim(),Telefono=r.Telefono!,MetodoPago=r.MetodoPago,Estado="RECIBIDO"};
  foreach(var i in items){var subtotal=decimal.Round(i.CantidadKg*i.Producto.PrecioPorKg,2,MidpointRounding.AwayFromZero);p.Detalles.Add(new PedidoDetalle{ProductoId=i.ProductoId,Nombre=i.Producto.Nombre,CantidadKg=i.CantidadKg,PrecioPorKg=i.Producto.PrecioPorKg,Subtotal=subtotal});p.Total+=subtotal;i.Producto.ExistenciaKg-=i.CantidadKg;}
  p.Eventos.Add(new PedidoEvento{Estado="RECIBIDO"});db.Pedidos.Add(p);db.CarritoItems.RemoveRange(items);await db.SaveChangesAsync();await tx.CommitAsync();
  return Ok(new{p.Id,folio=Folio(p.Id),p.Total,p.MetodoPago,p.Estado});
 }
 [HttpGet("mios")][Authorize(Roles="CLIENTE")]
 public async Task<IActionResult> Mios()=>Ok((await Base().Where(p=>p.ClienteId==Uid).OrderByDescending(p=>p.Id).ToListAsync()).Select(Vista));
 [HttpGet("{id:int}")]
 public async Task<IActionResult> Detalle(int id){var p=await Base().FirstOrDefaultAsync(x=>x.Id==id);if(p==null)return NotFound();if(User.IsInRole("CLIENTE")&&p.ClienteId!=Uid||User.IsInRole("REPARTIDOR")&&p.RepartidorId!=Uid)return Forbid();if(!User.IsInRole("CLIENTE")&&!User.IsInRole("REPARTIDOR")&&!User.IsInRole("EMPLEADO")&&!User.IsInRole("ADMIN"))return Forbid();return Ok(Vista(p));}
 [HttpGet("dashboard")][Authorize(Roles="EMPLEADO,ADMIN")]
 public async Task<IActionResult> Dashboard([FromQuery]string? estado){if(estado!=null&&!Estados.Contains(estado))return BadRequest(new{mensaje="Filtro inválido"});var todos=await Base().OrderByDescending(p=>p.Id).ToListAsync();return Ok(new{contadores=Estados.ToDictionary(e=>e,e=>todos.Count(p=>p.Estado==e)),pedidos=todos.Where(p=>estado==null||p.Estado==estado).Select(Vista)});}
 [HttpPatch("{id:int}/estado")][Authorize(Roles="EMPLEADO,ADMIN")]
 public async Task<IActionResult> Estado(int id,EstadoRequest r){await using var tx=await db.Database.BeginTransactionAsync(IsolationLevel.Serializable);var p=await Obtener(id);if(p==null)return NotFound();int a=Array.IndexOf(Estados,p.Estado),z=Array.IndexOf(Estados,r.Estado);if(z<0)return BadRequest(new{mensaje="Estado inválido"});if(z==a)return Ok(Vista(p));if(z==3)return BadRequest(new{mensaje="La entrega debe confirmarla el repartidor"});if(z>a+1)return BadRequest(new{mensaje="No puedes saltar etapas"});if(z<a&&!r.ConfirmarRetroceso)return BadRequest(new{mensaje="Confirma el retroceso antes de continuar"});if(z==2){if(!p.RepartidorId.HasValue)return BadRequest(new{mensaje="Asigna un repartidor antes de continuar"});if(p.MetodoPago=="TRANSFERENCIA"&&!p.TransferenciaVerificada)return BadRequest(new{mensaje="Verifica la transferencia antes de continuar"});}
  p.Estado=r.Estado;p.Eventos.Add(new PedidoEvento{Estado=p.Estado});await db.SaveChangesAsync();await tx.CommitAsync();return Ok(Vista(p));}
 [HttpGet("repartidores")][Authorize(Roles="EMPLEADO,ADMIN")]
 public async Task<IActionResult> Repartidores()=>Ok(await db.TurnosRepartidor.Where(t=>t.Activo&&t.Usuario.Activo&&t.Usuario.Rol=="REPARTIDOR").Select(t=>new{t.UsuarioId,t.Usuario.Nombre}).ToListAsync());
 [HttpPatch("{id:int}/repartidor")][Authorize(Roles="EMPLEADO,ADMIN")]
 public async Task<IActionResult> Asignar(int id,RepartidorRequest r){var p=await Obtener(id);if(p==null)return NotFound();if(p.Estado=="ENTREGADO")return BadRequest(new{mensaje="Pedido entregado"});if(!await db.TurnosRepartidor.AnyAsync(t=>t.UsuarioId==r.RepartidorId&&t.Activo&&t.Usuario.Activo&&t.Usuario.Rol=="REPARTIDOR"))return BadRequest(new{mensaje="Repartidor sin turno activo"});p.RepartidorId=r.RepartidorId;p.AsignadoUtc=DateTime.UtcNow;await db.SaveChangesAsync();return Ok(new{mensaje="Repartidor asignado"});}
 [HttpPatch("{id:int}/verificar-transferencia")][Authorize(Roles="EMPLEADO,ADMIN")]
 public async Task<IActionResult> Verificar(int id){var p=await Obtener(id);if(p==null)return NotFound();if(p.MetodoPago!="TRANSFERENCIA")return BadRequest(new{mensaje="Este pedido no es por transferencia"});p.TransferenciaVerificada=true;await db.SaveChangesAsync();return Ok(new{mensaje="Transferencia verificada"});}
 [HttpGet("entregas")][Authorize(Roles="REPARTIDOR")]
 public async Task<IActionResult> Entregas()=>Ok((await Base().Where(p=>p.RepartidorId==Uid&&p.Estado!="ENTREGADO").OrderBy(p=>p.AsignadoUtc).ToListAsync()).Select(Vista));
 [HttpPatch("{id:int}/entregar")][Authorize(Roles="REPARTIDOR")]
 public async Task<IActionResult> Entregar(int id,EntregaRequest r){await using var tx=await db.Database.BeginTransactionAsync(IsolationLevel.Serializable);var p=await Obtener(id);if(p==null)return NotFound();if(p.RepartidorId!=Uid)return Forbid();if(p.Estado!="RUTA")return BadRequest(new{mensaje="El pedido debe estar En ruta"});if(p.MetodoPago=="EFECTIVO"&&!r.EfectivoCobrado)return BadRequest(new{mensaje="Confirma el cobro en efectivo"});if(p.MetodoPago=="TRANSFERENCIA"&&!p.TransferenciaVerificada)return BadRequest(new{mensaje="Transferencia no verificada"});p.EfectivoCobrado=p.MetodoPago=="EFECTIVO";p.Estado="ENTREGADO";p.EntregadoUtc=DateTime.UtcNow;p.Eventos.Add(new PedidoEvento{Estado="ENTREGADO"});await db.SaveChangesAsync();await tx.CommitAsync();return Ok(Vista(p));}
 [HttpPatch("turno")][Authorize(Roles="REPARTIDOR")]
 public async Task<IActionResult> Turno([FromBody]bool activo){var t=await db.TurnosRepartidor.FindAsync(Uid);if(t==null){t=new TurnoRepartidor{UsuarioId=Uid};db.TurnosRepartidor.Add(t);}t.Activo=activo;if(activo)t.InicioUtc=DateTime.UtcNow;await db.SaveChangesAsync();return Ok(new{t.Activo});}
 [HttpGet("turno")][Authorize(Roles="REPARTIDOR")]
 public async Task<IActionResult> MiTurno()=>Ok(new{activo=await db.TurnosRepartidor.AnyAsync(t=>t.UsuarioId==Uid&&t.Activo)});
 [HttpPost("push/suscripcion")][Authorize(Roles="CLIENTE")]
 public async Task<IActionResult> Suscribir(PushRequest r){if(!Uri.TryCreate(r.Endpoint,UriKind.Absolute,out var uri)||uri.Scheme!="https"||string.IsNullOrEmpty(r.P256dh)||string.IsNullOrEmpty(r.Auth))return BadRequest(new{mensaje="Suscripción inválida"});var s=await db.SuscripcionesPush.FirstOrDefaultAsync(x=>x.Endpoint==r.Endpoint);if(s==null){s=new SuscripcionPush{Endpoint=r.Endpoint};db.SuscripcionesPush.Add(s);}s.UsuarioId=Uid;s.P256dh=r.P256dh;s.Auth=r.Auth;await db.SaveChangesAsync();return Ok();}
}
