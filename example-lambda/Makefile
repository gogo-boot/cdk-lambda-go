.PHONY: build

build:
	GOARCH=arm64 GOOS=linux CGO_ENABLED=0 go build -tags lambda.norpc -o bootstrap main.go

clean:
	rm -f bootstrap

test:
	go test -v ./...

deps:
	go mod tidy


