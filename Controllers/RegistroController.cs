using CarniExpress.Auth.Data;
using CarniExpress.Auth.Models;
using CarniExpress.Auth.Services;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace CarniExpress.Auth.Controllers;

[ApiController]
[Route("api/registro")]
public class RegistroController(
    CarniDbContext db,
    IPasswordHasher<Usuario> hasher,
    JwtService jwt) : ControllerBase
{
    [HttpPost]
    public async Task<IActionResult> Registrar(RegistroRequest request)
    {
        var correo = request.Correo.Trim().ToLowerInvariant();

        if (await db.Usuarios.AnyAsync(u => u.Correo == correo))
            return Conflict(new { mensaje = "El correo ya está registrado" });

        var usuario = new Usuario
        {
            Nombre = request.Nombre.Trim(),
            Correo = correo,
            Telefono = request.Telefono,
            Rol = "CLIENTE",
            Activo = true,
            FechaRegistro = DateTime.UtcNow
        };

        usuario.PasswordHash = hasher.HashPassword(usuario, request.Contrasena);
        db.Usuarios.Add(usuario);

        try
        {
            await db.SaveChangesAsync();
        }
        catch (DbUpdateException)
        {
            return Conflict(new { mensaje = "No se pudo registrar. Verifica el correo" });
        }

        var (token, expira) = jwt.Crear(usuario);

        return StatusCode(201, new
        {
            mensaje = "Cuenta registrada correctamente",
            token,
            expiraUtc = expira,
            usuario = new PerfilDto(usuario.Id, usuario.Nombre, usuario.Correo, usuario.Telefono, usuario.Rol)
        });
    }
}
