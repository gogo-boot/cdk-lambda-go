package main

import (
	"context"
	"encoding/base64"
	"encoding/json"
	"fmt"
	"journey-update-mediator/kafka"
	"log"

	"github.com/aws/aws-lambda-go/events"
	"github.com/aws/aws-lambda-go/lambda"
)

type MSKMessage struct {
	ID int64 `json:"id"`
}

var kafkaProducer *kafka.Producer

// init initializes the database handler and Kafka producer once during cold start
func init() {
	var err error

	// Initialize Kafka producer (optional - don't fail if it's not configured)
	kafkaProducer, err = kafka.NewProducer()
	if err != nil {
		log.Printf("!!!!!!!!!!!! Warning: Failed to initialize Kafka producer: %v", err)
		log.Printf("Lambda will continue without Kafka producer functionality")
		kafkaProducer = nil
	}
}

// processMessage processes a single MSK message
func processMessage(ctx context.Context, record events.KafkaRecord) error {

	// Kafka messages are base64 encoded, must decode first
	decodedValue, err := base64.StdEncoding.DecodeString(record.Value)
	if err != nil {
		return fmt.Errorf("failed to decode base64 Kafka message: %w", err)
	}
	log.Println("Received Message:", string(decodedValue))

	// Parse the message
	var receivedMessage MSKMessage
	if err := json.Unmarshal(decodedValue, &receivedMessage); err != nil {
		return fmt.Errorf("failed to unmarshal Kafka message: %w", err)
	}

	produceMessage := MSKMessage{receivedMessage.ID + 1}

	// Create and send success result to Kafka if producer is available
	if kafkaProducer != nil {
		if err := kafkaProducer.SendMessage(ctx, "output-topic", "key", produceMessage); err != nil {
			log.Printf("Failed to send result to Kafka for id %d: %v", produceMessage.ID, err)
			// Don't fail the Lambda - just log the error
		}
	}

	return nil
}

func handler(ctx context.Context, event events.KafkaEvent) error {
	log.Printf("Lambda function invoked")
	// Process each record in the batch
	for topic, records := range event.Records {
		for _, record := range records {
			if err := processMessage(ctx, record); err != nil {
				log.Printf("Failed to process message - topic: %s, partition: %d, offset: %d, error: %v",
					topic, record.Partition, record.Offset, err)
				// Continue processing other messages even if one fails
				continue
			}
		}
	}
	log.Println("All MSK messages processed")
	return nil
}

func main() {
	lambda.Start(handler)
}
