.PHONY: help install build typecheck lint format format-check check clean up down reset ps logs

help:
	@echo "make install       install all workspace dependencies"
	@echo "make build         build every workspace"
	@echo "make typecheck     type-check every workspace"
	@echo "make lint          run eslint"
	@echo "make format        format with prettier"
	@echo "make format-check  check formatting"
	@echo "make check         format-check + lint + typecheck"
	@echo "make clean         remove build output"
	@echo "make up            start postgres + rabbitmq and wait until healthy"
	@echo "make down          stop containers, keep data"
	@echo "make reset         stop containers and delete volumes"
	@echo "make ps            show container status"
	@echo "make logs          follow container logs"

install:
	npm install

build:
	npm run build

typecheck:
	npm run typecheck

lint:
	npm run lint

format:
	npm run format

format-check:
	npm run format:check

check: format-check lint typecheck

clean:
	rm -rf */dist */.next */*.tsbuildinfo

up:
	docker compose up -d --wait

down:
	docker compose down

reset:
	docker compose down -v

ps:
	docker compose ps

logs:
	docker compose logs -f
