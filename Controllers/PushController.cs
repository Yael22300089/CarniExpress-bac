using CarniExpress.Auth.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace CarniExpress.Auth.Controllers;

[ApiController]
[Route("api/push")]
public class PushController(PushService push) : ControllerBase
{
    [HttpGet("clave-publica")]
    [AllowAnonymous]
    public IActionResult ClavePublica()
    {
        if (string.IsNullOrWhiteSpace(push.PublicKey))
            return StatusCode(503, new { mensaje = "Las notificaciones push no están configuradas" });

        return Ok(new { publicKey = push.PublicKey });
    }
}
