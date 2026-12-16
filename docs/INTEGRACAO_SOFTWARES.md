# Padrão de integração dos aplicativos com o CyanCode

Objetivo: cada aplicativo oferece acesso rápido ao portal **sem depender dele** para funcionar.

## Regras

1. Os botões/itens **apenas abrem o navegador padrão**. Nenhuma requisição automática à internet.
2. O aplicativo continua 100% funcional offline e com o portal fora do ar.
3. Se o navegador não abrir, mostre o endereço para o usuário copiar.
4. Centralize os endereços numa única classe/constante (troca de domínio = uma linha).
5. Não envie dados do usuário. Apenas a versão do aplicativo pode ir na URL de sugestões.

## Endereços estáveis

Com `PORTAL` = endereço do portal (hoje previsto: `https://srluther.github.io/CyanCode/`) e `<slug>` = pasta do projeto em `projects/`:

| Item | URL |
|---|---|
| Página oficial | `PORTAL/projetos/<slug>/` |
| Enviar sugestões | `PORTAL/feedback/<slug>/?versao=<versão>` |
| Documentação | `PORTAL/projetos/<slug>/documentacao/` |
| Histórico de atualizações | `PORTAL/projetos/<slug>/historico/` |
| Versões disponíveis | `PORTAL/projetos/<slug>/versoes/` |
| Dados para verificação de versão (opcional) | `PORTAL/projetos/<slug>/versao.json` |

`/feedback/<slug>/` redireciona para o Google Forms com o projeto pré-selecionado; o parâmetro `versao` (apenas letras, números, `.`, `-`, `+`; até 40 caracteres) preenche "Versão utilizada". Assim o endereço do formulário pode mudar sem nova versão do aplicativo.

### `versao.json`

```json
{
  "versaoEsquema": 1,
  "projeto": "multiscala",
  "estavel": { "versao": "1.1.0", "tag": "v1.1.0", "publicadoEm": "…", "arquivo": "…zip", "url": "https://github.com/…", "tamanho": 70945001, "sha256": "…", "notas": "https://github.com/…" },
  "experimental": null,
  "links": { "paginaOficial": "…", "sugestoes": "…", "documentacao": "…", "historico": "…", "versoes": "…" },
  "sincronizadoEm": "…"
}
```

Uso opcional: um aviso "há uma versão nova" iniciado **pelo usuário**. Nunca torne a inicialização dependente dessa consulta.

## Referência: MultiScala (C#/WinForms)

Implementado em `src/MultiScala.Planner/CyanCodeLinks.cs` (branch `feat/integracao-cyancode`): menu **Portal CyanCode** na barra de status com os cinco itens. Trecho essencial:

```csharp
internal static class CyanCodeLinks
{
    public const string Portal = "https://srluther.github.io/CyanCode/";
    public const string Projeto = "multiscala";
    public static string PaginaOficial => $"{Portal}projetos/{Projeto}/";
    public static string Sugestoes(string versao) => $"{Portal}feedback/{Projeto}/?versao={Uri.EscapeDataString(versao)}";

    public static void Abrir(string url)
    {
        try { Process.Start(new ProcessStartInfo(url) { UseShellExecute = true }); }
        catch (Win32Exception) { MessageBox.Show("Não foi possível abrir o navegador.\n\nAcesse manualmente:\n" + url); }
    }
}
```

Outras plataformas: Electron `shell.openExternal(url)`; Python `webbrowser.open(url)`; Java `Desktop.getDesktop().browse(URI)`.
