import Visualizador, { Caixa, Etiqueta, Sql, type Passo } from '../../../components/visualizacao/Visualizador.tsx'

const CODIGO = `// Apresentação: o menu do console
var servico = escopo.ServiceProvider.GetRequiredService<EmprestimoServico>();
await servico.EmprestarAsync(leitorId: 3, livroId: 8);

// Aplicação: o caso de uso (só conhece interfaces)
var leitor = await _leitores.ObterAsync(leitorId);
var livro = await _livros.ObterAsync(livroId);
leitor.Emprestar(livro);
await _leitores.SalvarAsync();

// Domínio: a regra, dentro da entidade
if (_emprestimos.Count(e => e.Aberto) >= 3)
    throw new RegraDeNegocioException("Limite de 3 livros.");
_emprestimos.Add(new Emprestimo(this, livro));

// Infraestrutura: o EF Core, atrás da interface
return _db.Leitores.Include(l => l.Emprestimos).FirstOrDefaultAsync(l => l.Id == id);
return _db.SaveChangesAsync();`

type Camada = 'Apresentação' | 'Aplicação' | 'Domínio' | 'Infraestrutura'

interface Estado {
  ativa: Camada
  pilha: string[]
  sql: string | null
  nota?: string
}

const CAMADAS: { nome: Camada; projeto: string; conhece: string }[] = [
  { nome: 'Apresentação', projeto: 'Biblioteca.Console', conhece: 'todas (monta o sistema)' },
  { nome: 'Infraestrutura', projeto: 'Biblioteca.Infrastructure', conhece: 'Aplicação, Domínio, EF Core' },
  { nome: 'Aplicação', projeto: 'Biblioteca.Application', conhece: 'Domínio' },
  { nome: 'Domínio', projeto: 'Biblioteca.Domain', conhece: 'ninguém' },
]

const SELECT_LEITOR = `SELECT [l].[Id], [l].[Nome], [e].[Id], [e].[Aberto], [e].[LivroId], ...
FROM [Leitores] AS [l]
LEFT JOIN [Emprestimos] AS [e] ON [l].[Id] = [e].[LeitorId]
WHERE [l].[Id] = @id`
const INSERT = `INSERT INTO [Emprestimos] ([Aberto], [Data], [LeitorId], [LivroId])
OUTPUT INSERTED.[Id]
VALUES (@p0, @p1, @p2, @p3);`

const PASSOS: Passo<Estado>[] = [
  {
    linha: 1,
    texto: 'O menu pede o caso de uso ao contêiner. O contêiner lê o construtor do EmprestimoServico, vê que ele quer ILeitorRepositorio e ILivroRepositorio, e entrega as implementações com EF Core, todas com o mesmo DbContext do escopo.',
    estado: { ativa: 'Apresentação', pilha: ['Menu'], sql: null, nota: 'nenhuma linha daqui menciona EF Core' },
  },
  {
    linha: 2,
    texto: 'A apresentação só chama o caso de uso com os dados que o usuário digitou. Ela não sabe como emprestar, nem onde os dados estão.',
    estado: { ativa: 'Apresentação', pilha: ['Menu', 'EmprestimoServico.EmprestarAsync'], sql: null },
  },
  {
    linha: 5,
    texto: 'O caso de uso pede o leitor a _leitores, que para ele é só um ILeitorRepositorio: um contrato. Ele não sabe que do outro lado existe um banco.',
    estado: { ativa: 'Aplicação', pilha: ['Menu', 'EmprestimoServico.EmprestarAsync'], sql: null },
  },
  {
    linha: 16,
    texto: 'A chamada cai na implementação, na Infraestrutura. É aqui, e só aqui, que aparecem DbContext, Include e LINQ que vira SQL.',
    estado: { ativa: 'Infraestrutura', pilha: ['Menu', 'EmprestimoServico.EmprestarAsync', 'LeitorRepositorio.ObterAsync'], sql: SELECT_LEITOR },
  },
  {
    linha: 6,
    texto: 'De volta à Aplicação com um Leitor de domínio na mão. O livro vem pelo mesmo caminho, através do ILivroRepositorio.',
    estado: { ativa: 'Aplicação', pilha: ['Menu', 'EmprestimoServico.EmprestarAsync'], sql: null },
  },
  {
    linha: 7,
    texto: 'O caso de uso não decide se pode emprestar: ele pede à entidade. A regra mora no domínio.',
    estado: { ativa: 'Aplicação', pilha: ['Menu', 'EmprestimoServico.EmprestarAsync'], sql: null },
  },
  {
    linha: 11,
    texto: 'Dentro do Leitor: o limite de 3 livros é conferido. Se fosse violado, a RegraDeNegocioException subiria até o menu, que mostraria a mensagem. C# puro, sem banco, sem tela.',
    estado: { ativa: 'Domínio', pilha: ['Menu', 'EmprestimoServico.EmprestarAsync', 'Leitor.Emprestar'], sql: null, nota: 'a lista _emprestimos é privada: este é o único jeito de emprestar' },
  },
  {
    linha: 13,
    texto: 'Regra cumprida: o empréstimo entra na coleção. O ChangeTracker (lá na Infraestrutura) vai perceber o objeto novo, mas o Domínio nem sabe que ele existe.',
    estado: { ativa: 'Domínio', pilha: ['Menu', 'EmprestimoServico.EmprestarAsync', 'Leitor.Emprestar'], sql: null },
  },
  {
    linha: 8,
    texto: 'O caso de uso manda salvar, de novo através da interface.',
    estado: { ativa: 'Aplicação', pilha: ['Menu', 'EmprestimoServico.EmprestarAsync'], sql: null },
  },
  {
    linha: 17,
    texto: 'O SaveChangesAsync encontra o empréstimo Added e gera o INSERT. Trocar o SQL Server por outro banco mexeria só nesta camada.',
    estado: { ativa: 'Infraestrutura', pilha: ['Menu', 'EmprestimoServico.EmprestarAsync', 'LeitorRepositorio.SalvarAsync'], sql: INSERT },
  },
  {
    linha: 2,
    texto: 'A pilha se desfaz e o controle volta ao menu, que mostra "Empréstimo registrado". Na API do dia 11, só esta camada muda: o resto é reaproveitado como está.',
    estado: { ativa: 'Apresentação', pilha: ['Menu'], sql: null },
  },
]

function Estado({ estado }: { estado: Estado }) {
  return (
    <div className="space-y-4">
      <div className="grid gap-2 sm:grid-cols-2">
        {CAMADAS.map((c) => (
          <Caixa key={c.nome} titulo={c.projeto} destaque={c.nome === estado.ativa}>
            <p className="font-semibold">{c.nome}</p>
            <p className="text-xs text-suave">conhece: {c.conhece}</p>
          </Caixa>
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-sm text-suave">pilha de chamadas:</span>
        {estado.pilha.map((p, i) => (
          <Etiqueta key={p} texto={p} cor={i === estado.pilha.length - 1 ? 'azul' : 'cinza'} />
        ))}
      </div>
      {estado.nota && <p className="text-sm text-suave italic">{estado.nota}</p>}
      <Sql texto={estado.sql} vazio="nenhum SQL: esta camada não fala com o banco" />
    </div>
  )
}

export default function VisCamadas() {
  return (
    <Visualizador
      titulo="Um empréstimo atravessando as camadas"
      descricao="Siga a chamada do menu até o banco e de volta. Repare em quem conhece o quê."
      codigo={CODIGO}
      passos={PASSOS}
      Estado={Estado}
    />
  )
}
