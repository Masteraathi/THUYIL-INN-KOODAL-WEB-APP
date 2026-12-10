import pg from "pg";

const { Pool } = pg;

function buildCoords(cabinCode, bunkNum, level) {
  const cabinOffsetX = cabinCode === "C1" ? -4.5 : 4.5;
  const col = bunkNum % 2 === 1 ? -1.45 : 1.45;
  const row = bunkNum <= 2 ? -1.85 : 1.85;
  return {
    posX: cabinOffsetX + col,
    posY: level === "LOWER" ? 0.35 : 1.55,
    posZ: row,
  };
}

async function main() {
  const url = process.env.DATABASE_URL;
  if (!url) {
    console.log("No DATABASE_URL set — skipping PostgreSQL seed (runtime uses in-memory store).");
    return;
  }

  const needsSsl =
    process.env.PG_SSL === "true" ||
    url.includes("sslmode=require") ||
    url.includes(".render.com");

  const pool = new Pool({
    connectionString: url,
    max: 5,
    ...(needsSsl ? { ssl: { rejectUnauthorized: false } } : {}),
  });

  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    // Ensure shared Web + Mobile runtime persistence table always exists
    await client.query(`
      CREATE TABLE IF NOT EXISTS hostel_runtime_state (
        id TEXT PRIMARY KEY,
        state_json JSONB NOT NULL,
        passcodes_json JSONB NOT NULL,
        version BIGINT NOT NULL DEFAULT 1,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `);

    // Seed relational Prisma tables if pushed
    const tableCheck = await client.query(
      `SELECT to_regclass('public.hostel_master') AS h_tbl`
    );

    if (tableCheck.rows[0]?.h_tbl) {
      await client.query(
        `INSERT INTO hostel_master (
          id, code, name, legal_name, gstin, pan, address, city, district, state,
          pin_code, phone, email, police_station_name, police_jurisdiction, check_in_time, check_out_time, updated_at
        ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,NOW())
        ON CONFLICT (code) DO NOTHING`,
        [
          "hostel-thuyil-01",
          "TIK-MDU-01",
          "Thuyil Inn Koodal",
          "Thuyil Inn Koodal Hospitality",
          process.env.HOSTEL_GSTIN || "33AABCT6250M1Z4",
          process.env.HOSTEL_PAN || "AABCT6250M",
          "342/4, Plot No. 1, Madakulam Main Road, Madakkulam",
          "Madurai",
          "Madurai",
          "Tamil Nadu",
          "625003",
          process.env.HOSTEL_PHONE || "+91 98421 62503",
          process.env.HOSTEL_EMAIL || "desk@thuyilinnkoodal.in",
          "Subramaniapuram Police Station",
          "Madakkulam Beat — Madurai City",
          "13:00",
          "11:00",
        ]
      );

      const cabins = [
        ["cabin-1", "hostel-thuyil-01", "C1", "Cabin 1 — Vaigai Courtyard Dorm", 1, "MIXED", 8, -4.5, 0],
        ["cabin-2", "hostel-thuyil-01", "C2", "Cabin 2 — Koodal Heritage Dorm", 1, "MIXED", 8, 4.5, 0],
      ];
      for (const c of cabins) {
        await client.query(
          `INSERT INTO cabin_master (id, hostel_id, code, name, floor_number, gender_rule, capacity, position_x, position_z)
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)
           ON CONFLICT (code) DO NOTHING`,
          c
        );
      }

      for (const cabinCode of ["C1", "C2"]) {
        const cabinId = cabinCode === "C1" ? "cabin-1" : "cabin-2";
        for (let bunkNum = 1; bunkNum <= 4; bunkNum++) {
          for (const level of ["UPPER", "LOWER"]) {
            const prefix = level === "UPPER" ? "U" : "L";
            const bedCode = `${cabinCode}-${prefix}${bunkNum}`;
            const { posX, posY, posZ } = buildCoords(cabinCode, bunkNum, level);
            const tariff = level === "LOWER" ? 799 : 699;
            await client.query(
              `INSERT INTO bed_master (id, cabin_id, bed_code, bunk_number, level, base_tariff, operational_state, pos_x, pos_y, pos_z, updated_at)
               VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,NOW())
               ON CONFLICT (bed_code) DO NOTHING`,
              [`bed-${bedCode}`, cabinId, bedCode, bunkNum, level, tariff, "READY", posX, posY, posZ]
            );
          }
        }
      }
    }

    await client.query("COMMIT");
    console.log("PostgreSQL schema & seed ready for Thuyil Inn Koodal (16 beds, 2 cabins).");
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
    await pool.end();
  }
}

main().catch((err) => {
  console.error("db-seed error:", err);
  process.exit(1);
});
