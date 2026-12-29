.PHONY: dev test build storefront admin dev-all build-all clean

# Go API server, with hot reload if you have air installed (make dev-watch)
dev:
	go run ./cmd/server

dev-watch:
	air

test:
	go test ./...

# Build production API binary
build:
	go build -o bin/aclsons ./cmd/server

# Frontend dev servers
storefront:
	cd storefront && npm run dev

admin:
	cd admin && npm run dev

# Run API + both frontend dev servers together (needs 3 terminals in practice;
# this just documents the commands)
dev-all:
	@echo "Run these in separate terminals:"
	@echo "  make dev          (Go API, :8080)"
	@echo "  make storefront   (Astro SSR dev server, :4321)"
	@echo "  make admin        (Vite, :5173)"

# Build everything for deploy: API binary, storefront SSR bundle, admin static bundle
build-all: build
	cd storefront && npm run build
	cd admin && npm run build

# Run the storefront's production SSR build (after `make build-all`)
storefront-start:
	cd storefront && npm run start

clean:
	rm -rf bin/ storefront/dist admin/dist
