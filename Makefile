.PHONY: help install build typecheck lint format format-check check clean

help:
	@echo "make install       install all workspace dependencies"
	@echo "make build         build every workspace"
	@echo "make typecheck     type-check every workspace"
	@echo "make lint          run eslint"
	@echo "make format        format with prettier"
	@echo "make format-check  check formatting"
	@echo "make check         format-check + lint + typecheck"
	@echo "make clean         remove build output"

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
