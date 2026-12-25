# MAESTRO 1.5

Simulador de regência em português. O estúdio adapta a reprodução de gravações ao pulso e à intensidade do gesto. A detecção das mãos ocorre no dispositivo.

## Rodar

Sirva a pasta dist em localhost ou em HTTPS. Exemplo com Python 3 na raiz do projeto

    python -m http.server 8080 --directory dist

Abra http://localhost:8080 e escolha Demonstração. Em Configurações, use Diagnóstico local para verificar o modelo. Os testes usam Node.js 20 ou superior.

    node --test

## Ensaiar

1. Escolha a mão dominante na engrenagem e ative a câmera. Use boa iluminação.
2. Clique em Calibrar e desenhe um retângulo amplo com a palma aberta. A câmera precisa ver toda a mão.
3. Inicie a regência. Passe pelos alvos em sequência. A mão auxiliar controla o volume pela altura. Feche o punho auxiliar para cortar e abra para retomar.
4. Para coral, selecione o título da obra e Coral SATB. Carregue quatro gravações próprias alinhadas do mesmo arranjo. Mantenha uma pinça por 400 ms na altura correspondente à faixa para alterná-la no próximo pulso. As teclas 1 a 8 também alternam as faixas.
5. Mouse, toque ou Espaço funcionam sem câmera. Shift + Espaço marca um pulso forte. Esc pausa.

## Histórico

- v1.0.0 — palco, exercícios, reprodução e detecção simples.
- v1.5.0 — duas mãos, calibração, mesa SATB, relatório por pulso e backup local.

Desempenho guarda até 50 sessões no navegador. Exporte o JSON para mudar de dispositivo. Não publique gravações, backups ou credenciais neste repositório.

## Limites

As faixas são gravações com BPM de referência. A reprodução pode se afastar do ataque exato das notas. Não há síntese de vozes. O modelo pode confundir as mãos quando se cruzam ou saem do quadro. Não há avaliação de postura. A próxima etapa é medir latência em webcams físicas e aprimorar o alinhamento dos naipes.

## Dependências

MediaPipe Tasks Vision 0.10.22-rc.20250304 e WebAssembly do pacote @mediapipe/tasks-vision, Apache 2.0. Licença em dist/vision/LICENSE.txt. Modelo Google Hand Landmarker float16 v1 de https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task. As três trilhas instrumentais e a ilustração foram geradas para o simulador.

## Edição de concerto

A revisão visual mantém o motor 1.5 e separa o programa da área de regência. A direção visual e os limites dos testes estão em [DESIGN.md](DESIGN.md). Fontes Bodoni Moda e DM Sans distribuídas pelo Fontsource, com licenças OFL em dist/fonts.
