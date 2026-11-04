using EstudosCSharp.Api.Modelos;
using Microsoft.EntityFrameworkCore;

namespace EstudosCSharp.Api.Dados;

// Usuários que existem desde o primeiro start, lidos da seção "UsuariosIniciais" do appsettings.json.
// A senha fica só como hash. Para gerar o hash de uma senha nova: dotnet run -- --hash "minhaSenha"
public record UsuarioInicial(string Login, string Nome, string Tema, string SenhaHash);

public static class Semente
{
    public static async Task CriarBancoAsync(IServiceProvider services)
    {
        using var escopo = services.CreateScope();
        var db = escopo.ServiceProvider.GetRequiredService<EstudosContext>();
        var config = escopo.ServiceProvider.GetRequiredService<IConfiguration>();

        // Cria as tabelas na primeira vez. Se o modelo mudar, apague o banco (ou passe a usar migrations).
        await db.Database.EnsureCreatedAsync();

        var iniciais = config.GetSection("UsuariosIniciais").Get<List<UsuarioInicial>>() ?? [];
        foreach (var u in iniciais)
        {
            // Só cria quem ainda não existe: trocar a senha no appsettings depois não altera o banco.
            if (await db.Usuarios.AnyAsync(x => x.Login == u.Login))
                continue;

            db.Usuarios.Add(new Usuario
            {
                Login = u.Login,
                Nome = u.Nome,
                Tema = u.Tema,
                SenhaHash = u.SenhaHash,
            });
        }

        await db.SaveChangesAsync();
    }
}
