export const ENV = {
  PORT: process.env.PORT || 3000,
  SECRET_KEY: process.env.SECRET_KEY || "secret_key",
  PATH_TO_UPLOAD: process.env.UPLOAD_PATH || "uploads",
  BASE_URL: process.env.BASE_URL || "http://localhost:3000",
  SECRET_KEY_CRON: process.env.SECRET_KEY_CRON || "secret_key_cron",
};
