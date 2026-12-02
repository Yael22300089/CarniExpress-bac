using CarniExpress.Auth.Data;
using Microsoft.EntityFrameworkCore;
using System.Net;
using System.Text.Json;
using WebPush;

namespace CarniExpress.Auth.Services;

/// <summary>
/// Envía notificaciones push a las suscripciones registradas por un usuario.
/// Si las claves VAPID no están configuradas, la operación se ignora.
/// </summary>
public class PushService(CarniDbContext db, IConfiguration config, ILogger<PushService> logger)
{
    public string? PublicKey => config["Vapid:PublicKey"];

    private string? PrivateKey => config["Vapid:PrivateKey"];

    private string Subject => config["Vapid:Subject"] ?? "mailto:admin@carniexpress.com";

    public async Task NotificarAsync(int usuarioId, string titulo, string cuerpo, string url)
    {
        if (string.IsNullOrWhiteSpace(PublicKey) || string.IsNullOrWhiteSpace(PrivateKey))
            return;

        var suscripciones = await db.SuscripcionesPush
            .Where(s => s.UsuarioId == usuarioId)
            .ToListAsync();

        if (suscripciones.Count == 0)
            return;

        var cliente = new WebPushClient();
        var payload = JsonSerializer.Serialize(new { title = titulo, body = cuerpo, url });
        var vapid = new VapidDetails(Subject, PublicKey, PrivateKey);

        foreach (var suscripcion in suscripciones)
        {
            try
            {
                await cliente.SendNotificationAsync(
                    new PushSubscription(suscripcion.Endpoint, suscripcion.P256dh, suscripcion.Auth),
                    payload,
                    vapid);
            }
            catch (WebPushException ex)
            {
                logger.LogWarning(ex, "No se pudo enviar la notificación push a {Endpoint}", suscripcion.Endpoint);

                if (ex.StatusCode is HttpStatusCode.Gone or HttpStatusCode.NotFound)
                    db.SuscripcionesPush.Remove(suscripcion);
            }
        }

        await db.SaveChangesAsync();
    }
}
