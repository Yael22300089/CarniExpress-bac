namespace CarniExpress.Auth.Models;
public class Pedido {
 public int Id {get;set;} public int ClienteId {get;set;} public Usuario Cliente {get;set;}=null!;
 public DateTime CreadoUtc {get;set;}=DateTime.UtcNow; public string Estado {get;set;}="RECIBIDO";
 public decimal Total {get;set;} public string MetodoPago {get;set;}=""; public bool TransferenciaVerificada {get;set;}
 public bool EfectivoCobrado {get;set;} public DateTime? EntregadoUtc {get;set;}
 public decimal? Latitud {get;set;} public decimal? Longitud {get;set;}
 public string Referencia {get;set;}=""; public string Telefono {get;set;}="";
 public int? RepartidorId {get;set;} public Usuario? Repartidor {get;set;} public DateTime? AsignadoUtc {get;set;}
 public ICollection<PedidoDetalle> Detalles {get;set;}=new List<PedidoDetalle>();
 public ICollection<PedidoEvento> Eventos {get;set;}=new List<PedidoEvento>();
}
public class PedidoDetalle {public int Id {get;set;} public int PedidoId {get;set;} public Pedido Pedido {get;set;}=null!; public int ProductoId {get;set;} public string Nombre {get;set;}=""; public decimal CantidadKg {get;set;} public decimal PrecioPorKg {get;set;} public decimal Subtotal {get;set;}}
public class PedidoEvento {public int Id {get;set;} public int PedidoId {get;set;} public Pedido Pedido {get;set;}=null!; public string Estado {get;set;}=""; public DateTime FechaUtc {get;set;}=DateTime.UtcNow;}
public class TurnoRepartidor {public int UsuarioId {get;set;} public Usuario Usuario {get;set;}=null!; public bool Activo {get;set;} public DateTime InicioUtc {get;set;}=DateTime.UtcNow;}
public class SuscripcionPush {public int Id {get;set;} public int UsuarioId {get;set;} public string Endpoint {get;set;}=""; public string P256dh {get;set;}=""; public string Auth {get;set;}="";}
public record CrearPedidoRequest(decimal? Latitud,decimal? Longitud,string? Referencia,string? Telefono,string? MetodoPago);
public record EstadoRequest(string Estado,bool ConfirmarRetroceso=false);
public record RepartidorRequest(int RepartidorId);
public record EntregaRequest(bool EfectivoCobrado);
public record PushRequest(string Endpoint,string P256dh,string Auth);
