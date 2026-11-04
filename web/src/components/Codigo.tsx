import { useState, type ReactNode } from 'react'

// Destaque de sintaxe simples. Não é um parser completo, mas cobre o que aparece no guia:
// C#, SQL, TypeScript, JSON, terminal, XML (.csproj) e HTTP.

const PALAVRAS_CS =
  'abstract|as|async|await|base|bool|break|byte|case|catch|char|class|const|continue|decimal|default|delegate|do|double|else|enum|event|explicit|false|finally|float|for|foreach|get|global|if|implicit|in|init|int|interface|internal|is|let|long|namespace|new|not|null|object|operator|out|override|params|partial|private|protected|public|readonly|record|ref|required|return|sbyte|sealed|set|short|static|string|struct|switch|this|throw|true|try|typeof|uint|ulong|ushort|using|var|virtual|void|when|where|while|with|yield|and|or|nameof|from|select|group|by|into|orderby|join|equals|on|value'

const TIPOS_CS =
  'Console|Math|List|Dictionary|IEnumerable|IQueryable|ICollection|IList|Task|DateTime|DateOnly|TimeOnly|TimeSpan|Guid|Exception|InvalidOperationException|ArgumentException|ArgumentNullException|DbContext|DbSet|DbContextOptions|DbContextOptionsBuilder|ModelBuilder|EntityTypeBuilder|IEntityTypeConfiguration|EntityState|LogLevel|DbLoggerCategory|DbUpdateException|DbUpdateConcurrencyException|WebApplication|WebApplicationBuilder|Results|TypedResults|IResult|IActionResult|ActionResult|ControllerBase|HttpContext|CancellationToken|IServiceCollection|IConfiguration|ILogger|String|Int32|Decimal|Enumerable|Queryable|StringComparison|EF|Migration|MigrationBuilder|Assembly|Program|System|Func|Action|Nullable|ProblemDetails|StatusCodes|ApiController|Route|HttpGet|HttpPost|HttpPut|HttpDelete|FromBody|FromQuery|FromRoute|Key|Required|MaxLength|Column|Table|Precision|DatabaseGenerated|DatabaseGeneratedOption|Index|Unicode|NotMapped|Timestamp|ConcurrencyCheck|Fact|Theory|InlineData|Assert|IDbContextTransaction|QueryTrackingBehavior|QuerySplittingBehavior|DeleteBehavior'

const PALAVRAS_SQL =
  'select|from|where|and|or|not|insert|into|values|update|set|delete|create|table|alter|drop|add|primary|key|foreign|references|constraint|on|join|inner|left|right|outer|group|by|order|asc|desc|having|as|in|is|null|like|between|top|offset|rows|fetch|next|only|distinct|exists|union|all|case|when|then|else|end|begin|commit|rollback|transaction|tran|declare|exec|execute|procedure|proc|view|function|returns|return|index|unique|clustered|nonclustered|identity|default|with|nolock|updlock|holdlock|go|use|database|schema|output|inserted|deleted|merge|using|matched|int|bigint|nvarchar|varchar|nchar|char|decimal|bit|date|datetime2|datetime|uniqueidentifier|varbinary|max|rowversion|sequence|cascade|no|action|if|object_id|print'

const PALAVRAS_TS =
  'const|let|var|function|return|if|else|for|while|of|in|new|class|extends|import|export|from|default|async|await|try|catch|finally|throw|type|interface|enum|true|false|null|undefined|this|typeof|as|switch|case|break|readonly|public|private|implements|void|number|string|boolean|any|unknown|never'

type Regra = [grupo: string, padrao: string]

const r = String.raw

const REGRAS: Record<string, Regra[]> = {
  csharp: [
    ['comentario', r`\/\/.*|\/\*[\s\S]*?\*\/`],
    ['texto', r`\$?@?"""[\s\S]*?"""|\$?@"(?:[^"]|"")*"|@?\$"(?:[^"\\]|\\.)*"|"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)'`],
    ['numero', r`\b\d[\d_]*(?:\.\d+)?[mMdDfFLu]?\b`],
    ['palavra', r`\b(?:${PALAVRAS_CS})\b`],
    ['tipo', r`\b(?:${TIPOS_CS})\b|\bI[A-Z][a-z]\w*\b`],
    ['metodo', r`\b[A-Za-z_]\w*(?=\s*(?:<[\w<>, ?]*>)?\()`],
  ],
  sql: [
    ['comentario', r`--.*|\/\*[\s\S]*?\*\/`],
    ['texto', r`N?'(?:[^']|'')*'`],
    ['numero', r`\b\d+(?:\.\d+)?\b`],
    ['tipo', r`@@?\w+`],
    ['palavra', r`\b(?:${PALAVRAS_SQL})\b`],
    ['metodo', r`\b[A-Za-z_]\w*(?=\()`],
  ],
  ts: [
    ['comentario', r`\/\/.*|\/\*[\s\S]*?\*\/`],
    ['texto', r`\x60(?:[^\x60\\]|\\.)*\x60|"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'`],
    ['numero', r`\b\d+(?:\.\d+)?\b`],
    ['palavra', r`\b(?:${PALAVRAS_TS})\b`],
    ['tipo', r`\b[A-Z]\w*\b`],
    ['metodo', r`\b[A-Za-z_$][\w$]*(?=\()`],
  ],
  json: [
    ['tipo', r`"(?:[^"\\]|\\.)*"(?=\s*:)`],
    ['texto', r`"(?:[^"\\]|\\.)*"`],
    ['numero', r`-?\b\d+(?:\.\d+)?\b`],
    ['palavra', r`\b(?:true|false|null)\b`],
  ],
  bash: [
    ['comentario', r`(?:^|\s)#.*`],
    ['texto', r`"(?:[^"\\]|\\.)*"|'[^']*'`],
    ['palavra', r`^\s*(?:dotnet|npm|npx|git|cd|mkdir|sqlcmd|curl)\b`],
    ['tipo', r`\s--?[A-Za-z][\w-]*`],
  ],
  xml: [
    ['comentario', r`<!--[\s\S]*?-->`],
    ['texto', r`"[^"]*"`],
    ['palavra', r`<\/?[A-Za-z][\w.:-]*|\/?>`],
    ['tipo', r`\b[A-Za-z][\w:-]*(?==)`],
  ],
  http: [
    ['comentario', r`^#.*|^\/\/.*`],
    ['palavra', r`^(?:GET|POST|PUT|PATCH|DELETE)\b`],
    ['tipo', r`^[A-Za-z-]+(?=:)`],
    ['texto', r`"(?:[^"\\]|\\.)*"`],
    ['numero', r`\b\d{3}\b`],
  ],
}

const APELIDOS: Record<string, string> = {
  cs: 'csharp',
  'c#': 'csharp',
  typescript: 'ts',
  tsx: 'ts',
  js: 'ts',
  jsx: 'ts',
  javascript: 'ts',
  sh: 'bash',
  shell: 'bash',
  powershell: 'bash',
  ps: 'bash',
  csproj: 'xml',
  html: 'xml',
}

const ROTULOS: Record<string, string> = {
  csharp: 'C#',
  sql: 'SQL',
  ts: 'TypeScript',
  json: 'JSON',
  bash: 'terminal',
  xml: 'XML',
  http: 'HTTP',
  texto: 'texto',
}

export const normalizarLinguagem = (l?: string) => {
  const x = (l ?? 'csharp').toLowerCase()
  return APELIDOS[x] ?? x
}

export const rotuloLinguagem = (l: string) => ROTULOS[normalizarLinguagem(l)] ?? l

const CACHE = new Map<string, RegExp>()

function padrao(linguagem: string) {
  let re = CACHE.get(linguagem)
  if (!re) {
    const regras = REGRAS[linguagem]
    if (!regras) return null
    const flags = linguagem === 'sql' ? 'gim' : 'gm'
    re = new RegExp(regras.map(([g, p]) => `(?<${g}>${p})`).join('|'), flags)
    CACHE.set(linguagem, re)
  }
  re.lastIndex = 0
  return re
}

const CORES: Record<string, string> = {
  comentario: 'text-[#8a8fa3] italic',
  texto: 'text-[#a8e27a]',
  numero: 'text-[#ffad66]',
  palavra: 'text-[#c9a2ff]',
  tipo: 'text-[#6fd0ff]',
  metodo: 'text-[#ffd77a]',
}

export function colorir(codigo: string, linguagem = 'csharp'): ReactNode[] {
  const re = padrao(normalizarLinguagem(linguagem))
  if (!re) return [codigo]
  const partes: ReactNode[] = []
  let ultimo = 0
  for (const m of codigo.matchAll(re)) {
    const idx = m.index ?? 0
    if (m[0] === '') continue
    if (idx > ultimo) partes.push(codigo.slice(ultimo, idx))
    const grupo = Object.keys(m.groups ?? {}).find((k) => m.groups?.[k] !== undefined) ?? ''
    partes.push(
      <span key={idx} className={CORES[grupo]}>
        {m[0]}
      </span>,
    )
    ultimo = idx + m[0].length
  }
  partes.push(codigo.slice(ultimo))
  return partes
}

interface Props {
  codigo: string
  titulo?: string
  linguagem?: string
}

export default function Codigo({ codigo, titulo, linguagem = 'csharp' }: Props) {
  const [copiado, setCopiado] = useState(false)

  const copiar = async () => {
    try {
      await navigator.clipboard.writeText(codigo)
      setCopiado(true)
      setTimeout(() => setCopiado(false), 1500)
    } catch {
      // área de transferência indisponível
    }
  }

  return (
    <div className="overflow-hidden rounded-lg border border-codigo-borda bg-codigo">
      <div className="flex items-center gap-3 border-b border-codigo-borda px-4 py-2">
        <span className="min-w-0 flex-1 truncate font-mono text-xs text-[#9a9db0]">
          {titulo ?? rotuloLinguagem(linguagem)}
        </span>
        <button
          onClick={copiar}
          className="cursor-pointer rounded px-2 py-0.5 font-mono text-xs text-[#9a9db0] transition hover:bg-white/10 hover:text-white"
        >
          {copiado ? 'copiado' : 'copiar'}
        </button>
      </div>
      <pre className="overflow-x-auto px-5 py-4 font-mono text-[0.8rem] leading-relaxed text-[#e8e8f0]">
        <code>{colorir(codigo, linguagem)}</code>
      </pre>
    </div>
  )
}
