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
	maxDepth = 16
	maxItems = 400_000
)

var errDocument = errors.New("malformed document")

// reasonableNumber stops what no practice produces. jsonb stores "1e131000" in a few bytes and gives back all the 131
// thousand digits: without this, a 20 KB request would become an answer of hundreds of MB.
func reasonableNumber(f float64) (float64, bool) {
	switch a := math.Abs(f); {
	case a > 1e15 || math.IsNaN(a):
		return 0, false
	case a < 1e-9:
		return 0, true
	}
	return f, true
}

// cleanDocument rewrites a JSON object one piece at a time, without building the tree: in memory, "[{},{},{}…]" takes
// fifty times the size of the text. On the way it drops what Postgres does not accept in jsonb.
func cleanDocument(raw []byte) ([]byte, error) {
	d := json.NewDecoder(bytes.NewReader(raw))
	d.UseNumber()
	var out bytes.Buffer
	out.Grow(len(raw))
	type level struct {
		object bool
		n      int // keys and values already written
	}
	var stack []level
	for items := 0; ; items++ {
		tok, err := d.Token()
		if errors.Is(err, io.EOF) && items > 0 && len(stack) == 0 {
			return out.Bytes(), nil
		}
		if err != nil || items > maxItems || (items == 0) != (len(stack) == 0) {
			return nil, errDocument
		}
		delim, isDelim := tok.(json.Delim)
		if isDelim && (delim == '}' || delim == ']') {
			stack = stack[:len(stack)-1]
			out.WriteByte(byte(delim))
			continue
		}
		if len(stack) > 0 {
			top := &stack[len(stack)-1]
			switch {
			case top.object && top.n%2 == 1:
				out.WriteByte(':')
			case top.n > 0:
				out.WriteByte(',')
			}
			top.n++
		}
		switch x := tok.(type) {
		case json.Delim:
			if len(stack) >= maxDepth {
				return nil, errDocument
			}
			stack = append(stack, level{object: x == '{'})
			out.WriteByte(byte(x))
		case string:
			text, err := json.Marshal(noNull(x))
			if err != nil {
				return nil, err
			}
			out.Write(text)
		case json.Number:
			f, err := x.Float64()
			short, ok := reasonableNumber(f)
			if err != nil || !ok {
				return nil, errDocument
			}
			out.WriteString(strconv.FormatFloat(short, 'f', -1, 64))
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
			return nil, errDocument
		}
	}
}
