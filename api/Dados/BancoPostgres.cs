using Npgsql;

namespace EstudosCSharp.Api.Dados;

public static class BancoPostgres
{
    // Serviços como o Neon entregam a conexão no formato URL (postgresql://usuario:senha@host/banco?sslmode=require),
    // mas o Npgsql espera "Host=...;Username=...". Aqui fazemos a conversão.
    public static string ConverterUrl(string url)
    {
        if (!url.StartsWith("postgres", StringComparison.OrdinalIgnoreCase))
            return url; // já está no formato do Npgsql

        var uri = new Uri(url);
        var credenciais = uri.UserInfo.Split(':', 2);

        var builder = new NpgsqlConnectionStringBuilder
        {
            Host = uri.Host,
            Port = uri.IsDefaultPort || uri.Port <= 0 ? 5432 : uri.Port,
            Database = uri.AbsolutePath.TrimStart('/'),
            Username = Uri.UnescapeDataString(credenciais[0]),
            Password = credenciais.Length > 1 ? Uri.UnescapeDataString(credenciais[1]) : null,
            SslMode = SslMode.Require,
        };
        return builder.ConnectionString;
    }
}
