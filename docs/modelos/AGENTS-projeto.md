<!--
Trecho para o AGENTS.md (ou CLAUDE.md) do REPOSITÓRIO DE CADA PROJETO publicado no portal CyanCode.
Copie a partir da linha "## Portal CyanCode" e troque <slug> pelo slug do projeto.
-->

## Portal CyanCode

Este projeto é publicado em https://cyancodebr.github.io/projetos/<slug>/. O portal lê este repositório automaticamente:

- **Versões e downloads** vêm dos releases do GitHub. Para uma versão nova aparecer: publique um release (não rascunho) com o arquivo de distribuição anexado e, de preferência, um `<arquivo>.sha256` ao lado. Pré-releases aparecem como "Experimental".
- **Mantenha o nome do arquivo de distribuição no mesmo padrão** dos releases anteriores (só a versão muda). Se precisar mudar, o cadastro no portal (`distribuicao.arquivoPrincipal`) também precisa mudar.
- **Histórico de atualizações** vem do `CHANGELOG.md`; **documentação** vem dos arquivos listados no cadastro, lidos na tag do último release estável. Não renomeie nem apague esses arquivos sem atualizar o cadastro no portal.
- Funcionalidade nova que mereça destaque na página do projeto: proponha a alteração no portal (repositório `CyanCodeBR/CyanCodeBR.github.io`, arquivo `projects/<slug>/project.yaml`), seguindo o `AGENTS.md` de lá.
- Os links do aplicativo para o portal (se houver) apontam para endereços estáveis: `/projetos/<slug>/`, `/feedback/<slug>/?versao=X`. Não troque por links diretos do Google Forms.
