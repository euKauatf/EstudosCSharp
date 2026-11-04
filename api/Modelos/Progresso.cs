namespace EstudosCSharp.Api.Modelos;

// "Não comecei" não é gravado: a ausência de registro já significa isso.
public enum StatusTarefa
{
    NaoComecei = 0,
    Fazendo = 1,
    Concluido = 2,
}

public class Progresso
{
    public int Id { get; set; }

    public int UsuarioId { get; set; }
    public Usuario Usuario { get; set; } = null!;

    // Trilha permite reaproveitar o guia em outros estudos (ex.: "efcore-14-dias")
    public required string Trilha { get; set; }

    // Lição ("licao-3") ou tarefa do projeto ("d3-seed")
    public required string ItemId { get; set; }

    public StatusTarefa Status { get; set; }
    public DateTime AtualizadoEm { get; set; }
}
