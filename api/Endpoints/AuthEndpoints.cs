using System.Security.Claims;
using EstudosCSharp.Api.Dados;
using EstudosCSharp.Api.Modelos;
using EstudosCSharp.Api.Seguranca;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authentication.Cookies;
using Microsoft.EntityFrameworkCore;

namespace EstudosCSharp.Api.Endpoints;

public record LoginRequest(string Login, string Senha);

public record TemaRequest(string Tema);

public record UsuarioDto(string Login, string Nome, string Tema)
{
    public static UsuarioDto De(Usuario u) => new(u.Login, u.Nome, u.Tema);
}

public static class AuthEndpoints
{
    public static void MapAuth(this IEndpointRouteBuilder app)
    {
        var grupo = app.MapGroup("/api/auth");

        grupo.MapPost("/login", async (LoginRequest req, EstudosContext db, HttpContext http) =>
        {
            var login = req.Login?.Trim().ToLowerInvariant() ?? "";
            var usuario = await db.Usuarios.FirstOrDefaultAsync(u => u.Login == login);

            // mesma resposta para "usuário não existe" e "senha errada"
            if (usuario is null || !Senhas.Conferir(req.Senha ?? "", usuario.SenhaHash))
                return Results.Unauthorized();

            var identidade = new ClaimsIdentity(
                [
                    new Claim(ClaimTypes.NameIdentifier, usuario.Id.ToString()),
                    new Claim(ClaimTypes.Name, usuario.Login),
                ],
                CookieAuthenticationDefaults.AuthenticationScheme);

            await http.SignInAsync(
                CookieAuthenticationDefaults.AuthenticationScheme,
                new ClaimsPrincipal(identidade),
                new AuthenticationProperties { IsPersistent = true });

            return Results.Ok(UsuarioDto.De(usuario));
        })
        .RequireRateLimiting("login");

        grupo.MapPost("/logout", async (HttpContext http) =>
        {
            await http.SignOutAsync(CookieAuthenticationDefaults.AuthenticationScheme);
            return Results.NoContent();
        });

        grupo.MapGet("/eu", async (ClaimsPrincipal user, EstudosContext db) =>
        {
            var usuario = await db.Usuarios.FindAsync(user.UsuarioId());
            return usuario is null ? Results.Unauthorized() : Results.Ok(UsuarioDto.De(usuario));
        })
        .RequireAuthorization();

        // Cada usuário escolhe o próprio tema (branco, rosa ou preto)
        grupo.MapPut("/tema", async (TemaRequest req, ClaimsPrincipal user, EstudosContext db) =>
        {
            if (!Temas.Validos.Contains(req.Tema))
                return Results.BadRequest();

            var usuario = await db.Usuarios.FindAsync(user.UsuarioId());
            if (usuario is null)
                return Results.Unauthorized();

            usuario.Tema = req.Tema;
            await db.SaveChangesAsync();
            return Results.Ok(UsuarioDto.De(usuario));
        })
        .RequireAuthorization();
    }

    public static int UsuarioId(this ClaimsPrincipal user) =>
        int.Parse(user.FindFirstValue(ClaimTypes.NameIdentifier)!);
}
