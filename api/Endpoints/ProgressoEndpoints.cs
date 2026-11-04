using System.Security.Claims;
using System.Text.RegularExpressions;
using EstudosCSharp.Api.Dados;
using EstudosCSharp.Api.Modelos;
using Microsoft.EntityFrameworkCore;

namespace EstudosCSharp.Api.Endpoints;

public record ProgressoDto(string ItemId, StatusTarefa Status, DateTime AtualizadoEm);

public record AlterarStatusRequest(StatusTarefa Status);

public static partial class ProgressoEndpoints
{
    public static void MapProgresso(this IEndpointRouteBuilder app)
    {
        var grupo = app.MapGroup("/api/progresso").RequireAuthorization();

        // Progresso do usuário logado em uma trilha
        grupo.MapGet("/{trilha}", async (string trilha, ClaimsPrincipal user, EstudosContext db) =>
        {
            var usuarioId = user.UsuarioId();
            var lista = await db.Progressos
                .Where(p => p.UsuarioId == usuarioId && p.Trilha == trilha)
                .Select(p => new ProgressoDto(p.ItemId, p.Status, p.AtualizadoEm))
                .ToListAsync();

            return Results.Ok(lista);
        });

        // Marca o andamento de uma lição ou tarefa
        grupo.MapPut("/{trilha}/{itemId}", async (
            string trilha, string itemId, AlterarStatusRequest req, ClaimsPrincipal user, EstudosContext db) =>
        {
            if (!IdValido(trilha) || !IdValido(itemId) || !Enum.IsDefined(req.Status))
                return Results.BadRequest();

            var usuarioId = user.UsuarioId();
            var atual = await db.Progressos.FirstOrDefaultAsync(p =>
                p.UsuarioId == usuarioId && p.Trilha == trilha && p.ItemId == itemId);

            await Gravar(db, usuarioId, trilha, itemId, req.Status, atual);
            return Results.NoContent();
        });
    }

    // Insere, atualiza ou remove (quando volta para "Não comecei").
    private static async Task Gravar(
        EstudosContext db, int usuarioId, string trilha, string itemId, StatusTarefa status, Progresso? atual)
    {
        if (status == StatusTarefa.NaoComecei)
        {
            if (atual is not null)
                db.Progressos.Remove(atual);
        }
        else if (atual is null)
        {
            db.Progressos.Add(new Progresso
            {
                UsuarioId = usuarioId,
                Trilha = trilha,
                ItemId = itemId,
                Status = status,
                AtualizadoEm = DateTime.UtcNow,
            });
        }
        else
        {
            atual.Status = status;
            atual.AtualizadoEm = DateTime.UtcNow;
        }

        await db.SaveChangesAsync();
    }

    private static bool IdValido(string id) => id.Length <= 60 && FormatoId().IsMatch(id);

    [GeneratedRegex("^[a-z0-9-]+$")]
    private static partial Regex FormatoId();
}
