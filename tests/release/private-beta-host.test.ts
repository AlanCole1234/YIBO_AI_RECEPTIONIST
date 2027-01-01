import { execFileSync } from "node:child_process";
import { expect, it } from "vitest";

it("restarts a single owner after a crash, checks alarms and recovers an online backup", () => {
  const result = execFileSync(process.execPath, ["--import","tsx","tests/fixtures/private-beta-host.mts"], {
    env: { PATH: process.env.PATH }, timeout: 45000, encoding: "utf8",
  });
  expect(result).toContain("Isolated private beta recovery drill passed");
}, 50000);

it("keeps S3 versions private, restricts deletion to restic locks and scopes metric publishing", async () => {
  const { readFileSync } = await import("node:fs");
  const template = (name: string) => JSON.parse(readFileSync("deploy/aws/phone-beta/" + name + ".json", "utf8"));
  const { Vault, RequireTLS, Writer } = template("backup-storage").Resources;
  expect(Vault.DeletionPolicy).toBe("Retain");
  expect(Vault.UpdateReplacePolicy).toBe("Retain");
  expect(Vault.Properties.VersioningConfiguration.Status).toBe("Enabled");
  expect(Vault.Properties.PublicAccessBlockConfiguration).toEqual({
    BlockPublicAcls: true, IgnorePublicAcls: true, BlockPublicPolicy: true, RestrictPublicBuckets: true,
  });
  expect(Vault.Properties.BucketEncryption.ServerSideEncryptionConfiguration[0].ServerSideEncryptionByDefault.SSEAlgorithm).toBe("AES256");
  expect(RequireTLS.Properties.PolicyDocument.Statement[0]).toMatchObject({
    Effect:"Deny", Principal:"*", Action:"s3:*", Condition:{ Bool:{"aws:SecureTransport":"false"} },
  });
  const statements = Writer.Properties.PolicyDocument.Statement;
  expect(statements).toHaveLength(3);
  expect(statements[0].Resource).toEqual({"Fn::GetAtt":["Vault","Arn"]});
  expect(statements[1].Resource).toEqual({"Fn::Sub":"${Vault.Arn}/yibo/*"});
  for (const stmt of statements.slice(0,2)) for (const action of stmt.Action)
    expect(action).not.toMatch(/Delete|\*|PutBucket/);
  expect(statements[2]).toEqual({ Effect:"Allow", Action:["s3:DeleteObject"], Resource:{"Fn::Sub":"${Vault.Arn}/yibo/locks/*"} });
  expect(template("metrics-policy").Statement).toEqual([{
    Effect:"Allow", Action:"cloudwatch:PutMetricData", Resource:"*",
    Condition:{StringEquals:{"cloudwatch:namespace":"YIBO/PrivateBeta"}},
  }]);
});
