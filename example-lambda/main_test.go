package main

import (
	"context"
	"testing"
)

func TestHandler(t *testing.T) {
	// Call the handler function
	ctx := context.Background()
	handler(ctx)
}
