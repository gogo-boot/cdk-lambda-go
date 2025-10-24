import * as cdk from 'aws-cdk-lib';
import {Duration, RemovalPolicy} from "aws-cdk-lib";
import { Construct } from 'constructs';
import * as lambda from 'aws-cdk-lib/aws-lambda';
import * as path from "path";
import * as cr from 'aws-cdk-lib/custom-resources';
import { ManagedKafkaEventSource } from 'aws-cdk-lib/aws-lambda-event-sources';

export interface MyLambdaStackProps extends cdk.StackProps {}

export class MyLambdaStack extends cdk.Stack {

    constructor(scope: Construct, id: string, props: MyLambdaStackProps) {
        super(scope, id, props);

        const clusterArn = 'arn:aws:kafka:eu-central-1:acountid:';

        const getBrokers = new cr.AwsCustomResource(this, 'GetMSKBrokers', {
            onUpdate: {
                service: 'Kafka',
                action: 'getBootstrapBrokers',
                parameters: {
                    ClusterArn: clusterArn
                },
                physicalResourceId: cr.PhysicalResourceId.of('msk-brokers')
            },
            policy: cr.AwsCustomResourcePolicy.fromSdkCalls({
                resources: [clusterArn]
            })
        });

        // Define the ExampleLambda Lambda function
        const goLambda = new lambda.Function(this, "ExampleLambda", {
            runtime: lambda.Runtime.PROVIDED_AL2023, // Use the custom runtime
            handler: "bootstrap", // Go binary name
            architecture: lambda.Architecture.ARM_64, // Use ARM architecture, cheaper and better performance

            currentVersionOptions: {
                removalPolicy: RemovalPolicy.RETAIN
            },

            // lambda.Code.fromAsset will pack artifact from "/asset-output" directory.
            // therefor the "bootstrap" file must be located in this directory.
            code: lambda.Code.fromAsset(path.join(__dirname, '../example-lambda'), {  // Path to Go binary
                bundling: {
                    image: cdk.DockerImage.fromRegistry("golang:1.25"),
                    command: [
                        'bash', '-c',
                        'GOARCH=arm64 GOOS=linux CGO_ENABLED=0 go build -tags lambda.norpc -o /asset-output/bootstrap main.go'
                    ],
                },
            }),
            environment: {
                'KAFKA_BROKERS': getBrokers.getResponseField('BootstrapBrokerStringSaslIam'),
            },
            // vpc: this.vpc,
            // vpcSubnets: {
            //     subnets: [subnet1, subnet2, subnet3]
            // },
            // securityGroups: [MySecurityGroup],
            // timeout: cdk.Duration.seconds(10) // Limit timeout to 10 seconds
        });

        const version = goLambda.currentVersion;

        const alias = new lambda.Alias(this, 'Alias', {
            aliasName: 'prod',
            version,
        });

        alias.addEventSource(new ManagedKafkaEventSource({
            clusterArn,
            topic: 'test-topic-1', // Kafka topic to consume from
            batchSize: 1,   // Low latency tuning
            startingPosition: lambda.StartingPosition.TRIM_HORIZON,
            consumerGroupId: "my-consumer-group",
            maxBatchingWindow: Duration.millis(0), // Low latency tuning
            // Each event poller can handle up to 5 MBps of throughput.
            // To optimize performance, you may need to adjust both provisioned pollers and function concurrency settings.
            // You can monitor provisioned poller usage using the ProvisionedPollers metric in Amazon CloudWatch.
            provisionedPollerConfig: {
                minimumPollers: 1,
                maximumPollers: 3,
            },
            //  onFailure: OnFailureDestination,  // Todo - It can be SQS or SNS
        }))

        // provisioned lambda concurrency
        const scalingTarget = alias.addAutoScaling({ minCapacity: 1, maxCapacity: 5 });
        scalingTarget.scaleOnUtilization({
            utilizationTarget: 0.5,
        });
    }
}
