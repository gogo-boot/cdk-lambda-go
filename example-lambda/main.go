package main

import (
	"context"
	"log"

	"github.com/aws/aws-lambda-go/lambda"
)

func handler(ctx context.Context) (string, error) {
	log.Printf("Lambda function invoked")
	return "Hello, World!", nil
}

func main() {
	lambda.Start(handler)
}
