# Perguntas frequentes

> Respostas baseadas no [README oficial do MultiScala](https://github.com/SrLuther/MultiScala#readme).

## O MultiScala precisa de internet?

Não. Ele funciona 100% local, inclusive em computadores sem acesso à internet.

## Preciso instalar alguma coisa antes?

Não. O executável já traz o .NET, o SQLite, o OR-Tools e as DLLs do Visual C++. Basta extrair o ZIP e executar `MultiScala.Planner.exe`.

## Onde ficam os meus dados?

Em `%LOCALAPPDATA%\MultiScala\v2\`, fora da pasta do programa.

## Perco os dados ao trocar de versão?

Não. Ao trocar de versão, basta substituir o executável: os dados continuam no mesmo local.

## O MultiScala garante que a escala cumpre a legislação trabalhista?

Não. O MultiScala garante o cumprimento das regras configuradas. Ele não conhece a legislação, as CCT/ACT nem as normas municipais, e não certifica conformidade trabalhista. Cabe à empresa configurar as políticas conforme as normas aplicáveis.

## O que acontece quando não existe uma escala possível?

A escala não é publicada. O validador independente nunca aprova uma escala com violação de regra obrigatória, e o programa explica qual regra impede a escala.

## Por que o Windows mostra um aviso ao abrir o programa?

O executável não tem assinatura digital, então o Windows pode exibir o aviso do SmartScreen. Confira o código SHA-256 do arquivo baixado antes de executá-lo (veja o Guia de instalação).
