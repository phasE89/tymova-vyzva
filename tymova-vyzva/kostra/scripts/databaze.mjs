// The database's SQL: supabase/schema.sql with the first settings from vyzva.config.ts.
import { readFile } from "node:fs/promises";
import { startSettings } from "../lib/goal.ts";

/** `teamCode`: the code a live game starts with, so that no name is ever open to strangers; the local games have none. */
export async function databaseSql(change = {}, teamCode = "") {
  // An editor or git on Windows may have changed the ends of lines.
  const schema = (await readFile(new URL("../supabase/schema.sql", import.meta.url), "utf8")).replaceAll("\r\n", "\n");
  const row = JSON.stringify({ id: 1, revision: 0, reactions: 0, ...startSettings(), ...change }).replaceAll("'", "''");
  const insert = `-- The settings of the team; from now on the coach changes them in /admin.
insert into public.settings select * from jsonb_populate_record(null::public.settings, '${row}');
${teamCode ? `-- Without this code nobody sees the names. The coach finds it, inside the link for the children, in /admin (Soupiska).
update public.entrances set team_code = '${teamCode}' where id = 1;
` : ""}
commit;
`;
  // The first lines warn against pasting schema.sql alone; this is the file to paste.
  const body = schema.slice(schema.indexOf("--\n"), schema.lastIndexOf("commit;"));
  return "-- Vlož celý soubor do Supabase (SQL Editor) a jednou ho spusť. Jde to jen do prázdné databáze.\n" + body + insert;
}
