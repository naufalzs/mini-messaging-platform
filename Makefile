.PHONY: help install build typecheck lint format format-check check clean up down reset ps logs db-generate db-migrate db-migrate-create db-deploy db-status db-studio db-format api-dev worker-dev fe-dev stack stack-down ci

help:
	@echo "make install       install all workspace dependencies"
	@echo "make build         build every workspace"
	@echo "make typecheck     type-check every workspace"
	@echo "make lint          run eslint"
	@echo "make format        format with prettier"
	@echo "make format-check  check formatting"
	@echo "make check         format-check + lint + typecheck"
	@echo "make ci            exactly what GitHub Actions runs"
	@echo "make clean         remove build output"
	@echo "make up            start postgres + rabbitmq and wait until healthy"
	@echo "make down          stop containers, keep data"
	@echo "make reset         stop containers and delete volumes"
	@echo "make ps            show container status"
	@echo "make logs          follow container logs"
	@echo "make db-generate   generate the prisma client from schema.prisma"
	@echo "make db-migrate    create (if schema changed) and apply migrations, dev only"
	@echo "make db-migrate-create name=xyz  create a migration without applying it"
	@echo "make db-deploy     apply existing migrations (docker/ci)"
	@echo "make db-status     show migration status"
	@echo "make db-studio     open prisma studio"
	@echo "make db-format     format schema.prisma"
	@echo "make api-dev       run the api in watch mode (loads api-service/.env)"
	@echo "make worker-dev    run the worker in watch mode (loads worker-service/.env)"
	@echo "make fe-dev        run the frontend on http://localhost:3010"
	@echo "make stack         build and start the whole stack in docker (ui :3010, api :3011)"
	@echo "make stack-down    stop the docker stack, keep data"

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

DB = npx -w @messaging/database prisma

db-generate:
	$(DB) generate

db-migrate:
	$(DB) migrate dev

db-migrate-create:
	@test -n "$(name)" || (echo "usage: make db-migrate-create name=add_receiver_index" && exit 1)
	$(DB) migrate dev --create-only --name $(name)

db-deploy:
	$(DB) migrate deploy

db-status:
	$(DB) migrate status

db-studio:
	$(DB) studio

db-format:
	$(DB) format

api-dev:
	cd api-service && set -a && . ./.env && set +a && npm run dev

worker-dev:
	cd worker-service && set -a && . ./.env && set +a && npm run dev

fe-dev:
	npm run dev -w frontend

stack:
	docker compose up -d --build --wait

stack-down:
	docker compose down

ci:
	npm run format:check
	npm run lint
	npm run typecheck
