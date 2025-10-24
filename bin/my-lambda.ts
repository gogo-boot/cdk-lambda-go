#!/usr/bin/env node
import 'source-map-support/register';
import * as cdk from 'aws-cdk-lib';
import { MyLambdaStack } from '../lib/my-lambda-stack';

const awsAccountID: string = process.env.AWS_ACCOUNT_ID as string;
const awsRegion: string = process.env.AWS_REGION as string;

const environment = { account: awsAccountID, region: awsRegion };

const app = new cdk.App();
new MyLambdaStack(app, 'MyLambdaStack', {
    env: environment,
});