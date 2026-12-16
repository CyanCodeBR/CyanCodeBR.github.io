# Guia de instalação e atualização

> Conteúdo baseado no [README oficial do MultiScala](https://github.com/SrLuther/MultiScala#readme).

## Requisitos

- Windows 10 ou 11 de **64 bits**.
- Não é necessário instalar .NET, SQLite, OR-Tools nem o Visual C++: o executável já traz tudo.
- Não é necessário acesso à internet.

## Instalação

1. Baixe o arquivo `MultiScala-Planner-<versão>-win-x64.zip` na página do projeto.
2. (Recomendado) Confira o código SHA-256 do arquivo — veja a seção abaixo.
3. Extraia o ZIP em qualquer pasta.
4. Execute `MultiScala.Planner.exe`.

Não há instalador. O banco de dados fica em `%LOCALAPPDATA%\MultiScala\v2\`, fora da pasta do programa.

> **Aviso do Windows:** o executável não tem assinatura digital, por isso o Windows pode exibir o aviso do SmartScreen na primeira execução.

## Conferindo a integridade do arquivo

No PowerShell, dentro da pasta onde o ZIP foi salvo:

```powershell
Get-FileHash -Algorithm SHA256 .\MultiScala-Planner-<versão>-win-x64.zip
```

O resultado deve ser idêntico ao código SHA-256 exibido na página de downloads (maiúsculas e minúsculas não importam). Se for diferente, não execute o arquivo e baixe-o novamente pela página oficial.

## Atualização

1. Baixe o ZIP da nova versão.
2. Substitua o executável antigo pelo novo.

Os dados continuam em `%LOCALAPPDATA%\MultiScala\v2\`; trocar o executável não apaga o banco.

> [!WARNING]
> **Atualizando da 1.0.x para a 1.1.0:** o banco de dados passa para o esquema 2. Ele é atualizado sozinho ao abrir, com cópia de segurança verificada antes, na pasta `backups`. Depois de atualizado, o banco não abre mais na 1.0.x.

Antes de atualizar, leia as notas de lançamento da nova versão na página de versões do projeto.
