const pool = require("./db");

async function test() {
  try {
    await pool.query("SELECT NOW()");
    console.log("Database terhubung ✅");
  } catch (error) {
    console.error("Database gagal terhubung ❌:", error.message);
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
}

test();
