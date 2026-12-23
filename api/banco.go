package main

import (
	"context"
	"embed"
	"errors"
	"fmt"
	"io/fs"
	"log/slog"
	"sort"
	"time"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
)

//go:embed migracoes/*.sql
var migracoes embed.FS

func abrir(ctx context.Context, url string) (*pgxpool.Pool, error) {
	if url == "" {
		return nil, errors.New("defina DATABASE_URL")
	}
	cfg, err := pgxpool.ParseConfig(url)
	if err != nil {
		return nil, errors.New("DATABASE_URL inválida")
	}
	cfg.MaxConns = 8
	cfg.ConnConfig.RuntimeParams["statement_timeout"] = "60000"
	cfg.ConnConfig.RuntimeParams["timezone"] = "UTC"
	db, err := pgxpool.NewWithConfig(ctx, cfg)
	if err != nil {
		return nil, err
	}
	// No primeiro deploy a API pode subir antes do banco.
	for i := 0; ; i++ {
		if err = db.Ping(ctx); err == nil {
			return db, nil
		}
		if i >= 30 {
			return nil, fmt.Errorf("banco não respondeu: %w", err)
		}
		select {
		case <-ctx.Done():
			return nil, ctx.Err()
		case <-time.After(time.Second):
		}
	}
}

// migrar aplica os arquivos que faltam, em ordem, cada um na própria transação.
func migrar(ctx context.Context, db *pgxpool.Pool) error {
	conn, err := db.Acquire(ctx)
	if err != nil {
		return err
	}
	defer conn.Release()
	// Trava para duas cópias da API não migrarem juntas.
	const trava = 7216501
	if _, err := conn.Exec(ctx, "SELECT pg_advisory_lock($1)", trava); err != nil {
		return err
	}
	defer conn.Exec(context.WithoutCancel(ctx), "SELECT pg_advisory_unlock($1)", trava)
	if _, err := conn.Exec(ctx, "CREATE TABLE IF NOT EXISTS migracoes (nome text PRIMARY KEY, aplicada_em timestamptz NOT NULL DEFAULT now())"); err != nil {
		return err
	}
	nomes, err := fs.Glob(migracoes, "migracoes/*.sql")
	if err != nil {
		return err
	}
	sort.Strings(nomes)
	for _, nome := range nomes {
		var feita bool
		if err := conn.QueryRow(ctx, "SELECT EXISTS (SELECT 1 FROM migracoes WHERE nome = $1)", nome).Scan(&feita); err != nil {
			return err
		}
		if feita {
			continue
		}
		sql, err := migracoes.ReadFile(nome)
		if err != nil {
			return err
		}
		err = pgx.BeginFunc(ctx, conn, func(tx pgx.Tx) error {
			// Uma migração pode demorar mais que o limite das consultas normais.
			if _, err := tx.Exec(ctx, "SET LOCAL statement_timeout = 0"); err != nil {
				return err
			}
			if _, err := tx.Exec(ctx, string(sql)); err != nil {
				return err
			}
			_, err := tx.Exec(ctx, "INSERT INTO migracoes (nome) VALUES ($1)", nome)
			return err
		})
		if err != nil {
			return fmt.Errorf("migração %s: %w", nome, err)
		}
		slog.Info("migração aplicada", "nome", nome)
	}
	return nil
}
