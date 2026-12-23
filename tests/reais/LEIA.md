# Guitarra de verdade

Recortes do **Guitar-TECHS**, gravados com guitarra elétrica direto no cabo, sem amplificador nem efeito, por músicos profissionais. É o mesmo tipo de som que chega de uma placa ou pedaleira.

> Hegel Pedroza, Wallace Abreu, Ryan M. Corey e Iran R. Roman. *Guitar-TECHS: An Electric Guitar Dataset Covering Techniques, Musical Excerpts, Chords and Scales Using a Diverse Array of Hardware*. ICASSP 2025. <https://zenodo.org/records/14963133>

Licença: [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/deed.pt-br). Mudanças feitas aqui: recorte, primeiro canal, 16 bits e meio segundo de silêncio no começo. O volume é o original.

| Arquivo | O que é |
| --- | --- |
| `notas` | Quatro casas em cada corda, da solta à 19 |
| `acordes` | Tríades maiores nas três cordas agudas, em duas guitarras, batidas devagar |
| `escala` | Escala de Dó, duas notas por segundo |
| `dedilhado` | Trecho musical com cordas soando umas por cima das outras |

O `.json` diz a hora, a corda e a casa de cada batida. Vem de um captador MIDI, que percebe a nota de 20 a 80 ms depois da palhetada: não serve para conferir tempo com precisão.

Para refazer ou recortar outros trechos, baixe do Zenodo os `directinput_*.wav` e `midi_*.mid`, uma pasta por pacote, e rode `node dev/recortar-reais.mjs <pasta>`.
