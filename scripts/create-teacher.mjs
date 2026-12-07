#!/usr/bin/env node
/**
 * Adds a vetted volunteer teacher and prints a new passcode ONCE.
 *
 *   node scripts/create-teacher.mjs "Display name" alim
 *
 * Teacher type: qari | hafiz | alim. Run it on your own computer only: it reads
 * .env.local for the Supabase service role key. The passcode is generated here,
 * shown once in your terminal, and stored only as a scrypt hash (never in SQL
 * or in the repository). Give it to the teacher privately.
 */
import { randomBytes, scrypt as scryptCallback } from "node:crypto";
import { readFileSync } from "node:fs";
import { promisify } from "node:util";
import { createClient } from "@supabase/supabase-js";

const scrypt = promisify(scryptCallback);

function readEnv() {
  const env = {};
  for (const line of readFileSync(new URL("../.env.local", import.meta.url), "utf8").split(/\r?\n/)) {
    const match = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)$/);
    if (match) env[match[1]] = match[2].trim().replace(/^['"]|['"]$/g, "");
  }
  return env;
}

const [displayName, teacherType] = process.argv.slice(2);
if (!displayName || displayName.length < 2 || displayName.length > 60 || !["qari", "hafiz", "alim"].includes(teacherType)) {
  console.error('Usage: node scripts/create-teacher.mjs "Display name" qari|hafiz|alim');
  process.exit(1);
}

const env = readEnv();
if (!env.NEXT_PUBLIC_SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY) {
  console.error("Add NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY to .env.local first.");
  process.exit(1);
}

const db = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, {
  auth: { persistSession: false, autoRefreshToken: false },
});

// 4 groups of 4 easy-to-read characters, e.g. "K7QM-3XPA-9TWD-H2RF" (about 78 bits).
const ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
const passcode = Array.from(randomBytes(16), (b) => ALPHABET[b % ALPHABET.length])
  .join("")
  .match(/.{4}/g)
  .join("-");

const salt = randomBytes(16);
const hash = await scrypt(passcode, salt, 64);

const { data: teacher, error } = await db
  .from("teachers")
  .insert({ display_name: displayName, teacher_type: teacherType, vetted: true })
  .select("id")
  .single();
if (error) {
  console.error("Could not add the teacher:", error.message);
  process.exit(1);
}

const { error: secretError } = await db
  .from("teacher_secrets")
  .insert({ teacher_id: teacher.id, passcode_hash: `${salt.toString("hex")}:${hash.toString("hex")}` });
if (secretError) {
  await db.from("teachers").delete().eq("id", teacher.id);
  console.error("Could not save the passcode:", secretError.message);
  process.exit(1);
}

console.log(`\nTeacher added: ${displayName} (${teacherType})`);
console.log(`Passcode (shown only now, give it privately): ${passcode}\n`);
