using System.Text.Json.Serialization;
using System.Threading.RateLimiting;
using EstudosCSharp.Api.Dados;
using EstudosCSharp.Api.Endpoints;
using EstudosCSharp.Api.Seguranca;
using Microsoft.AspNetCore.Authentication.Cookies;
using Microsoft.AspNetCore.DataProtection;
using Microsoft.EntityFrameworkCore;

// Modo utilitário: "dotnet run -- --hash minhaSenha" mostra o hash para colocar no appsettings.json
if (args is ["--hash", var senhaParaHash])
{
    Console.WriteLine(Senhas.GerarHash(senhaParaHash));
    return;
}

var builder = WebApplication.CreateBuilder(args);

// Hospedado, o banco pode ser PostgreSQL, informado na variável DATABASE_URL.
// Localmente, sem essa variável, usa o SQLite do appsettings.json.
var urlPostgres = builder.Configuration["DATABASE_URL"];
builder.Services.AddDbContext<EstudosContext>(o =>
{
    if (!string.IsNullOrWhiteSpace(urlPostgres))
        o.UseNpgsql(BancoPostgres.ConverterUrl(urlPostgres));
    else
        o.UseSqlite(builder.Configuration.GetConnectionString("Estudos"));
});

// As chaves que protegem o cookie de login ficam no banco (servidores gratuitos apagam o disco a cada reinício)
builder.Services.AddDataProtection()
    .SetApplicationName("estudos-csharp")
    .PersistKeysToDbContext<EstudosContext>();

// Status como texto no JSON ("Concluido" em vez de 2), mais fácil de ler no front e no navegador
builder.Services.ConfigureHttpJsonOptions(o =>
    o.SerializerOptions.Converters.Add(new JsonStringEnumConverter()));

// Login por cookie: o navegador guarda a sessão e manda em toda requisição.
builder.Services
    .AddAuthentication(CookieAuthenticationDefaults.AuthenticationScheme)
    .AddCookie(o =>
    {
        o.Cookie.Name = "estudos.sessao";
        o.Cookie.HttpOnly = true;
        o.Cookie.SameSite = SameSiteMode.Strict;
        // fora do ambiente local, o cookie só trafega por HTTPS
        o.Cookie.SecurePolicy = builder.Environment.IsDevelopment()
            ? CookieSecurePolicy.SameAsRequest
            : CookieSecurePolicy.Always;
        o.ExpireTimeSpan = TimeSpan.FromDays(30);
        o.SlidingExpiration = true;

        // é uma API: em vez de redirecionar para uma página de login, responde 401/403
        o.Events.OnRedirectToLogin = ctx =>
        {
            ctx.Response.StatusCode = StatusCodes.Status401Unauthorized;
            return Task.CompletedTask;
        };
        o.Events.OnRedirectToAccessDenied = ctx =>
        {
            ctx.Response.StatusCode = StatusCodes.Status403Forbidden;
            return Task.CompletedTask;
        };
    });

builder.Services.AddAuthorization();

// No máximo 10 tentativas de login por minuto por IP.
// Atrás de um proxy (Vercel, Render), o IP real vem no cabeçalho X-Forwarded-For.
builder.Services.AddRateLimiter(o =>
{
    o.RejectionStatusCode = StatusCodes.Status429TooManyRequests;
    o.AddPolicy("login", http => RateLimitPartition.GetFixedWindowLimiter(
        http.Request.Headers["X-Forwarded-For"].ToString().Split(',')[0].Trim() is { Length: > 0 } ip
            ? ip
            : http.Connection.RemoteIpAddress?.ToString() ?? "?",
        _ => new FixedWindowRateLimiterOptions { PermitLimit = 10, Window = TimeSpan.FromMinutes(1) }));
});

var app = builder.Build();

await Semente.CriarBancoAsync(app.Services);

app.UseDefaultFiles();
app.UseStaticFiles();
app.UseRateLimiter();
app.UseAuthentication();
app.UseAuthorization();

// usado pela hospedagem para saber se a API está no ar
app.MapGet("/api/saude", () => Results.Ok(new { status = "ok" }));

app.MapAuth();
app.MapProgresso();

// Em produção, o front (web/) é compilado para wwwroot e servido por aqui mesmo.
app.MapFallbackToFile("{*caminho:regex(^(?!api/).*$)}", "index.html");

app.Run();
