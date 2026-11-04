using EstudosCSharp.Api.Modelos;
using Microsoft.AspNetCore.DataProtection.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore;

namespace EstudosCSharp.Api.Dados;

public class EstudosContext(DbContextOptions<EstudosContext> options) : DbContext(options), IDataProtectionKeyContext
{
    public DbSet<Usuario> Usuarios => Set<Usuario>();
    public DbSet<Progresso> Progressos => Set<Progresso>();

    // Chaves que criptografam o cookie de login. Ficam no banco porque servidores gratuitos
    // apagam os arquivos a cada reinício; sem isso, a sessão cairia sempre que ele "dormir".
    public DbSet<DataProtectionKey> DataProtectionKeys => Set<DataProtectionKey>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<Usuario>(u =>
        {
            u.HasIndex(x => x.Login).IsUnique();
            u.Property(x => x.Login).HasMaxLength(60);
            u.Property(x => x.Nome).HasMaxLength(120);
            u.Property(x => x.Tema).HasMaxLength(20);
        });

        modelBuilder.Entity<Progresso>(p =>
        {
            // um registro por usuário + trilha + item (lição ou tarefa)
            p.HasIndex(x => new { x.UsuarioId, x.Trilha, x.ItemId }).IsUnique();
            p.Property(x => x.Trilha).HasMaxLength(60);
            p.Property(x => x.ItemId).HasMaxLength(60);
            // o SQLite não guarda o "tipo" da data; sem isso ela volta sem o Z de UTC
            p.Property(x => x.AtualizadoEm).HasConversion(v => v, v => DateTime.SpecifyKind(v, DateTimeKind.Utc));
            p.HasOne(x => x.Usuario).WithMany(u => u.Progressos).HasForeignKey(x => x.UsuarioId);
        });
    }
}
