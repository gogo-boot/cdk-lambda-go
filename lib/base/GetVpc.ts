import { IVpc, Vpc } from "aws-cdk-lib/aws-ec2";
import { Construct } from "constructs";

export const getVpc = (scope: Construct, vpcName: string): IVpc => {
  return Vpc.fromLookup(scope, "Vpc", {
    vpcName: vpcName,
  });
};
