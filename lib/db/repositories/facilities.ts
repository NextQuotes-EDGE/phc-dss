import { query, queryOne } from "../connection";

export interface DbFacility {
  id: string;
  name: string;
  code: string;
  address: string | null;
  state: string | null;
  lga: string | null;
  phone: string | null;
  is_active: boolean | number;
}

function rowToFacility(r: DbFacility) {
  return {
    id: r.id,
    name: r.name,
    code: r.code,
    address: r.address,
    state: r.state,
    lga: r.lga,
    phone: r.phone,
    isActive: Boolean(r.is_active),
  };
}

export async function getAllFacilities() {
  const rows = await query<DbFacility>("SELECT * FROM facilities ORDER BY name");
  return rows.map(rowToFacility);
}

export async function getFacilityById(id: string) {
  const r = await queryOne<DbFacility>("SELECT * FROM facilities WHERE id = ?", [id]);
  return r ? rowToFacility(r) : undefined;
}