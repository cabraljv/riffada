package main

import (
	"bytes"
	"encoding/json"
	"errors"
	"io"
	"math"
	"strconv"
)

const (
	fundoMax = 16
	itensMax = 400_000
)

var errDocumento = errors.New("documento fora do formato")

// numeroRazoavel barra o que nenhum treino produz. O jsonb guarda "1e131000" em poucos bytes e devolve os 131 mil
// dígitos por extenso: sem isto, um pedido de 20 KB viraria uma resposta de centenas de MB.
func numeroRazoavel(f float64) (float64, bool) {
	switch a := math.Abs(f); {
	case a > 1e15 || math.IsNaN(a):
		return 0, false
	case a < 1e-9:
		return 0, true
	}
	return f, true
}

// limparDocumento reescreve um objeto JSON um pedaço por vez, sem montar a árvore: em memória, "[{},{},{}…]" ocupa
// cinquenta vezes o tamanho do texto. No caminho tira o que o Postgres não aceita em jsonb.
func limparDocumento(bruto []byte) ([]byte, error) {
	d := json.NewDecoder(bytes.NewReader(bruto))
	d.UseNumber()
	var out bytes.Buffer
	out.Grow(len(bruto))
	type nivel struct {
		objeto bool
		n      int // chaves e valores já escritos
	}
	var pilha []nivel
	for itens := 0; ; itens++ {
		tok, err := d.Token()
		if errors.Is(err, io.EOF) && itens > 0 && len(pilha) == 0 {
			return out.Bytes(), nil
		}
		if err != nil || itens > itensMax || (itens == 0) != (len(pilha) == 0) {
			return nil, errDocumento
		}
		delim, eDelim := tok.(json.Delim)
		if eDelim && (delim == '}' || delim == ']') {
			pilha = pilha[:len(pilha)-1]
			out.WriteByte(byte(delim))
			continue
		}
		if len(pilha) > 0 {
			topo := &pilha[len(pilha)-1]
			switch {
			case topo.objeto && topo.n%2 == 1:
				out.WriteByte(':')
			case topo.n > 0:
				out.WriteByte(',')
			}
			topo.n++
		}
		switch x := tok.(type) {
		case json.Delim:
			if len(pilha) >= fundoMax {
				return nil, errDocumento
			}
			pilha = append(pilha, nivel{objeto: x == '{'})
			out.WriteByte(byte(x))
		case string:
			texto, err := json.Marshal(semZero(x))
			if err != nil {
				return nil, err
			}
			out.Write(texto)
		case json.Number:
			f, err := x.Float64()
			curto, ok := numeroRazoavel(f)
			if err != nil || !ok {
				return nil, errDocumento
			}
			out.WriteString(strconv.FormatFloat(curto, 'f', -1, 64))
		case bool:
			if x {
				out.WriteString("true")
			} else {
				out.WriteString("false")
			}
		case nil:
			out.WriteString("null")
		}
		if out.Bytes()[0] != '{' {
			return nil, errDocumento
		}
	}
}
