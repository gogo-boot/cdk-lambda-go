
# AWS Lambda example with CDK  
This project contains AWS Lambda functions written in Go, including a "Hello World" function and a Journey Update Mediator that processes MSK events and queries a database.

## Prerequisites

| Requirement      | Local Development | Deployment             |
|------------------|------------------|------------------------|
| Go 1.21 or later | required         |                        |
| Docker/Podman    | required         | required               |
| Node.js          |                  | required (for AWS CDK) |
| AWS CDK          |                  | required               |
| AWS CLI          |                  | required               |

### CDK CLI on Mac

You can install AWS CDK CLI using Homebrew:

```bash
brew install aws-cdk
```

## Project Structure
The directory structure is mixture of AWS SAM and AWS CDK components:

```
├── README.md                # Project documentation
├── bin/
│   └── my-lambda.ts         # CDK app entry point
├── lib/                     # CDK stack definitions
├── env/                     # Environment variables directory
│   └── .env.template        # Template for environment variables (committed)
├── example-lambda/          # MSK consumer Lambda function
└── docs/                    # Documentation assets
```

## Development Workflow
To deploy Lambda function there are two main options: **CDK** or **SAM**.
Image below illustrates the workflow:

![Development Workflow](docs/images/IaC_tools.png)

Our main Infrastructure as Code (IaC) is defined using AWS CDK, which allows us to manage
and provision AWS resources through code. So deployments to production and staging environments are handled via CDK.

Main purpose of using SAM is debugging the lambda functions locally during development. 
it is buggy and not supported well. AWS SAM is not working correctly with Go runtime,
so I chose CDK as main IaC tool. you can do workaround by implemnting main() function in separate file and call it from lambda_handler.go. if you want to debug it locally.

## Environment Variables Setup for Local Development

This project uses environment-specific `.env` files to manage configuration.
Authentication and Authorization will be processed via AWS IAM roles.


## Getting Started for development

### 1. Install Dependencies

```bash
npm install
CDK_DOCKER=podman cdk synth
```

### 2. Build the Lambda Functions

```bash
make -C example-lambda build
```

## Deployment

### CDK Deployment 
The project uses AWS CDK for infrastructure deployment with TypeScript definitions.

#### relevant Environment variables for cdk
```
export CDK_DOCKER=podman   # in case you want to use podman instead of docker
```

#### 1. Standard Deployment

Deploy the complete infrastructure stack:

```bash
# If you use direnv , you can omit variables set up
cdk deploy
```

#### 2. Quick Lambda Code Updates

For rapid development cycles when only Lambda function code changes:

```bash
# Hot-swap deployment - bypasses CloudFormation for faster updates
cdk deploy --hotswap 
```

**Benefits of `--hotswap`:**
- **Faster deployment** - Updates Lambda code directly without CloudFormation stack updates
- **Development efficiency** - Ideal for iterative Go code changes
- **Reduced deployment time** - From minutes to seconds for Lambda-only changes
- **Safe for development** - Automatically falls back to standard deployment if infrastructure changes are detected

⚠️ **Important**: `--hotswap` should only be used in development environments. Always use standard `cdk deploy` for production.

#### 3. Cleanup/Destroy Stack

```bash
# Remove all deployed resources
cdk destroy
```
