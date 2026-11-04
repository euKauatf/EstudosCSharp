namespace EstudosCSharp.Api.Modelos;

public class Usuario
{
    public int Id { get; set; }
    public required string Login { get; set; }
    public required string Nome { get; set; }

    // "branco", "rosa" ou "preto" (as cores ficam no front, em web/src/index.css)
    public required string Tema { get; set; }

    public required string SenhaHash { get; set; }

    public List<Progresso> Progressos { get; set; } = [];
}

public static class Temas
{
    public static readonly string[] Validos = ["branco", "rosa", "preto"];
}
