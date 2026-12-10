import { getPgPool } from "../src/lib/pg";
import { createInitialSeedState } from "../src/lib/seed-data";

async function main() {
  const pool = getPgPool();
  if (!pool) {
    console.log("No DATABASE_URL set — in-memory/runtime store already seeds automatically.");
    return;
  }

  const seed = createInitialSeedState();
  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    await client.query(
      `INSERT INTO hostel_master (id, code, name, legal_name, gstin, pan, address, city, district, state, pin_code, phone, email, police_station_name, police_jurisdiction, check_in_time, check_out_time)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17)
       ON CONFLICT (code) DO NOTHING`,
      [
        seed.hostel.id,
        seed.hostel.code,
        seed.hostel.name,
        seed.hostel.legalName,
        seed.hostel.gstin,
        seed.hostel.pan,
        seed.hostel.address,
        seed.hostel.city,
        seed.hostel.district,
        seed.hostel.state,
        seed.hostel.pinCode,
        seed.hostel.phone,
        seed.hostel.email,
        seed.hostel.policeStationName,
        seed.hostel.policeJurisdiction,
        seed.hostel.checkInTime,
        seed.hostel.checkOutTime,
      ]
    );

    for (const cabin of seed.cabins) {
      await client.query(
        `INSERT INTO cabin_master (id, hostel_id, code, name, floor_number, gender_rule, capacity, position_x, position_z)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)
         ON CONFLICT (code) DO NOTHING`,
        [
          cabin.id,
          cabin.hostelId,
          cabin.code,
          cabin.name,
          cabin.floorNumber,
          cabin.genderRule,
          cabin.capacity,
          cabin.positionX,
          cabin.positionZ,
        ]
      );
    }

    for (const bed of seed.beds) {
      await client.query(
        `INSERT INTO bed_master (id, cabin_id, bed_code, bunk_number, level, base_tariff, operational_state, pos_x, pos_y, pos_z)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)
         ON CONFLICT (bed_code) DO NOTHING`,
        [
          bed.id,
          bed.cabinId,
          bed.bedCode,
          bed.bunkNumber,
          bed.level,
          bed.baseTariff,
          bed.operationalState,
          bed.posX,
          bed.posY,
          bed.posZ,
        ]
      );
    }

    await client.query("COMMIT");
    console.log("PostgreSQL seed completed for Thuyil Inn Koodal Hostel OS (16 beds across 2 cabins).");
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
    await pool.end();
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
