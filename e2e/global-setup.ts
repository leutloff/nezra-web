import { applyMigrations } from "../lib/backend/testing/local-backend";

export default function setup() {
  applyMigrations();
}
