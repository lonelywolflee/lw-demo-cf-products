/** wrangler types가 만드는 Env에 secret을 더한다. secret은 설정하지 않을 수 있다. */
export type AppEnv = Env & { R2_ACCESS_KEY_ID?: string; R2_SECRET_ACCESS_KEY?: string };
