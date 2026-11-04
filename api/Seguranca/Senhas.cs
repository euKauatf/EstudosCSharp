using System.Security.Cryptography;

namespace EstudosCSharp.Api.Seguranca;

// Hash de senha com PBKDF2 (já vem no .NET, sem pacote extra).
// Formato salvo no banco: "iteracoes.salt.hash", com salt e hash em Base64.
public static class Senhas
{
    private const int Iteracoes = 210_000;
    private const int TamanhoSalt = 16;
    private const int TamanhoHash = 32;
    private static readonly HashAlgorithmName Algoritmo = HashAlgorithmName.SHA256;

    public static string GerarHash(string senha)
    {
        var salt = RandomNumberGenerator.GetBytes(TamanhoSalt);
        var hash = Rfc2898DeriveBytes.Pbkdf2(senha, salt, Iteracoes, Algoritmo, TamanhoHash);
        return $"{Iteracoes}.{Convert.ToBase64String(salt)}.{Convert.ToBase64String(hash)}";
    }

    public static bool Conferir(string senha, string salvo)
    {
        var partes = salvo.Split('.');
        if (partes.Length != 3 || !int.TryParse(partes[0], out var iteracoes))
            return false;

        var salt = Convert.FromBase64String(partes[1]);
        var esperado = Convert.FromBase64String(partes[2]);
        var calculado = Rfc2898DeriveBytes.Pbkdf2(senha, salt, iteracoes, Algoritmo, esperado.Length);

        // comparação em tempo constante, para não vazar informação pelo tempo de resposta
        return CryptographicOperations.FixedTimeEquals(calculado, esperado);
    }
}
