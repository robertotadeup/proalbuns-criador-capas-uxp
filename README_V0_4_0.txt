PROALBUNS CRIADOR DE CAPAS V0.4.0 — BASE ESTÁVEL

Objetivo desta versão:
Criar uma base limpa para validar centralização, sliders de tamanho, sliders de posição e cor, sem sombra/contorno/biblioteca/fotos.

O que esta versão faz:
1. Cria no máximo 1 camada de nome:
   PROALBUNS_TEXTO_NOME_CAPA
2. Cria no máximo 1 camada de frase:
   PROALBUNS_TEXTO_FRASE_CAPA
3. Antes de recriar, remove as camadas antigas com esses nomes.
4. Usa slider de tamanho para nome e frase.
5. Usa slider X para esquerda/direita.
6. Usa slider Y para cima/baixo.
7. Botões “Centralizar nome” e “Centralizar frase” zeram os offsets X/Y.
8. A cor usa botões, HEX e seletor simples por sliders RGB.

Importante:
- Esta versão é propositalmente simples.
- Sombra, contorno e seletor de cor visual avançado ficaram fora até confirmar que texto, tamanho e posição estão estáveis.
- Ao mudar tamanho, o plugin recria a camada limpa e centraliza novamente pelo centro visual dos bounds.

Como testar:
1. Remova versões antigas no UXP Developer Tool.
2. Carregue o manifest desta pasta.
3. Abra um PSD/JPG de teste.
4. Clique em “Montar / Atualizar textos”.
5. Mova Nome com os sliders X/Y.
6. Mova Frase com os sliders X/Y.
7. Mude o tamanho pelo slider.
8. Clique em Centralizar nome/frase.
9. Teste cor por botão, HEX e RGB.

O que conferir:
- Não pode duplicar camada.
- Slider de tamanho não pode jogar texto para fora do centro técnico.
- Sliders X/Y precisam mover texto de forma previsível.
- Centralizar deve voltar o offset para zero.
