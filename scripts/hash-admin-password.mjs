#!/usr/bin/env node
import crypto from "node:crypto";
import readline from "node:readline";

function hashPassword(password) {
  if (!password || password.length < 10) {
    throw new Error("Admin password must be at least 10 characters long.");
  }
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64, { N: 16384, r: 8, p: 1 });
  return `scrypt$${salt}$${derived.toString("hex")}`;
}

async function main() {
  const argPassword = process.argv.slice(2).join(" ").trim();
  if (argPassword) {
    console.log(hashPassword(argPassword));
    return;
  }

  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });

  rl.question("Enter new VegRate admin password (min 10 chars): ", (answer) => {
    rl.close();
    try {
      console.log("\nADMIN_PASSWORD_HASH=" + hashPassword(answer.trim()));
      console.log("ADMIN_SESSION_SECRET=" + crypto.randomBytes(32).toString("hex"));
    } catch (err) {
      console.error(err instanceof Error ? err.message : String(err));
      process.exit(1);
    }
  });
}

main();
