export interface CloudflareR2RuntimeConfig {
  accountId: string;
  bucket: string;
  accessKeyId: string;
  secretAccessKey: string;
}

export interface CloudflareR2RuntimeEnvironment {
  R2_ACCOUNT_ID?: string;
  R2_PRIVATE_BUCKET?: string;
  R2_ACCESS_KEY_ID?: string;
  R2_SECRET_ACCESS_KEY?: string;
}

const CONFIG_KEYS = [
  "R2_ACCOUNT_ID",
  "R2_PRIVATE_BUCKET",
  "R2_ACCESS_KEY_ID",
  "R2_SECRET_ACCESS_KEY",
] as const;

/** Returns null only when R2 is entirely unconfigured; partial configuration fails closed. */
export function readCloudflareR2RuntimeConfig(
  environment: CloudflareR2RuntimeEnvironment,
): CloudflareR2RuntimeConfig | null {
  const values = CONFIG_KEYS.map((key) => environment[key]);
  const configured = values.filter((value) => value !== undefined && value !== "");
  if (configured.length === 0) return null;
  if (configured.length !== CONFIG_KEYS.length || values.some((value) => !value)) {
    throw new Error("Private image storage configuration is incomplete.");
  }

  const [accountId, bucket, accessKeyId, secretAccessKey] = values as [string, string, string, string];
  if (!/^[a-f0-9]{32}$/i.test(accountId) || accessKeyId.trim() !== accessKeyId || secretAccessKey.trim() !== secretAccessKey) {
    throw new Error("Private image storage configuration is invalid.");
  }
  return { accountId, bucket, accessKeyId, secretAccessKey };
}
