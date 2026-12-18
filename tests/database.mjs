// Las pruebas crean cuentas y registros. Usar solo una base local desechable.
export const databaseUrl = process.env.SB_TEST_DATABASE_URL;
if (databaseUrl) {
  const u = new URL(databaseUrl);
  if (u.hostname !== "127.0.0.1" || !/^\/sb_test_[a-z0-9_]+$/.test(u.pathname) || u.search)
    throw Error("SB_TEST_DATABASE_URL requiere una base local sb_test_*");
}
