export interface ServerConfig {
  deliveryEmail: string;
  baseUrl: string;
  port: number;
}

export function getServerConfig(
  env: NodeJS.ProcessEnv = process.env,
): ServerConfig {
  const deliveryEmail = env.GOODQUESTION_DELIVERY_EMAIL?.trim();
  if (!deliveryEmail) {
    throw new Error(
      "Missing required environment variable: GOODQUESTION_DELIVERY_EMAIL. " +
        "Please specify the fixed recipient email for completed stories.",
    );
  }

  const baseUrl = env.GOODQUESTION_BASE_URL?.trim() || "http://localhost:3000";
  const port = env.PORT ? parseInt(env.PORT, 10) : 3000;

  return {
    deliveryEmail,
    baseUrl: baseUrl.replace(/\/$/, ""),
    port,
  };
}
