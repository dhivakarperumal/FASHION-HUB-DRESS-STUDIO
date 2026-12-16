import { db } from "../config/db.js";

function normalizeSavedAddress(body = {}) {
  const address = {
    name: typeof body.name === "string" ? body.name.trim() : "",
    email: typeof body.email === "string" ? body.email.trim().toLowerCase() : "",
    phone: typeof body.phone === "string" ? body.phone.trim() : "",
    street: typeof body.street === "string" ? body.street.trim() : "",
    city: typeof body.city === "string" ? body.city.trim() : "",
    state: typeof body.state === "string" ? body.state.trim() : "",
    country: typeof body.country === "string" ? body.country.trim() : "",
    pincode: typeof (body.pinCode ?? body.pincode) === "string"
      ? String(body.pinCode ?? body.pincode).trim()
      : "",
  };
  if (address.name.length < 2 || address.name.length > 255) {
    return { error: "Full name must be between 2 and 255 characters." };
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address.email) || address.email.length > 254) {
    return { error: "Enter a valid email address." };
  }
  if (address.phone.length < 6 || address.phone.length > 32) {
    return { error: "Enter a valid phone number." };
  }
  if (!address.street || address.street.length > 2000) {
    return { error: "Enter a valid street address." };
  }
  for (const field of ["city", "state", "country"]) {
    if (!address[field] || address[field].length > 255) {
      return { error: `Enter a valid ${field}.` };
    }
  }
  if (!/^\d{6}$/.test(address.pincode)) {
    return { error: "Enter a valid 6-digit PIN code." };
  }
  return { address };
}

function mapSavedAddress(row) {
  return {
    id: String(row.id),
    name: row.name,
    email: row.email,
    phone: row.phone,
    street: row.street,
    city: row.city,
    state: row.state,
    country: row.country,
    pinCode: row.pincode,
    isDefault: Boolean(row.is_default),
  };
}

async function getAddresses(connection, userId) {
  const [rows] = await connection.execute(
    `SELECT id, name, email, phone, street, city, state, country, pincode, is_default
     FROM user_saved_addresses
     WHERE user_id = ?
     ORDER BY is_default DESC, id ASC`,
    [userId],
  );
  return rows.map(mapSavedAddress);
}

function getAddressId(request, response) {
  const id = Number(request.params.addressId);
  if (!Number.isSafeInteger(id) || id < 1) {
    response.status(400).json({ message: "Address id is invalid." });
    return null;
  }
  return id;
}

export async function listMySavedAddresses(request, response) {
  try {
    return response.json({ addresses: await getAddresses(db, request.user.userId) });
  } catch (error) {
    console.error("Could not load saved addresses:", error);
    return response.status(500).json({ message: "Could not load your saved addresses." });
  }
}

export async function createMySavedAddress(request, response) {
  const result = normalizeSavedAddress(request.body);
  if (result.error) return response.status(400).json({ message: result.error });

  let connection;
  let transactionStarted = false;
  try {
    connection = await db.getConnection();
    await connection.beginTransaction();
    transactionStarted = true;
    const [[user]] = await connection.execute(
      "SELECT user_id FROM users WHERE user_id = ? LIMIT 1 FOR UPDATE",
      [request.user.userId],
    );
    if (!user) {
      await connection.rollback();
      transactionStarted = false;
      return response.status(404).json({ message: "User account not found." });
    }
    const [[countRow]] = await connection.execute(
      "SELECT COUNT(*) AS address_count FROM user_saved_addresses WHERE user_id = ?",
      [request.user.userId],
    );
    const isDefault = Number(countRow.address_count) === 0 ? 1 : 0;
    const address = result.address;
    const [insertResult] = await connection.execute(
      `INSERT INTO user_saved_addresses
         (user_id, name, email, phone, street, city, state, country, pincode, is_default)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        request.user.userId,
        address.name,
        address.email,
        address.phone,
        address.street,
        address.city,
        address.state,
        address.country,
        address.pincode,
        isDefault,
      ],
    );
    const addresses = await getAddresses(connection, request.user.userId);
    await connection.commit();
    transactionStarted = false;
    const savedAddress = addresses.find((item) => item.id === String(insertResult.insertId));
    return response.status(201).json({
      address: savedAddress,
      addresses,
      message: "Address saved.",
    });
  } catch (error) {
    if (transactionStarted) await connection.rollback();
    console.error("Could not save address:", error);
    return response.status(500).json({ message: "Could not save this address." });
  } finally {
    if (connection) connection.release();
  }
}

export async function updateMySavedAddress(request, response) {
  const id = getAddressId(request, response);
  if (id == null) return undefined;
  const result = normalizeSavedAddress(request.body);
  if (result.error) return response.status(400).json({ message: result.error });

  try {
    await db.execute(
      `UPDATE user_saved_addresses
       SET name = ?, email = ?, phone = ?, street = ?, city = ?, state = ?, country = ?, pincode = ?
       WHERE id = ? AND user_id = ?`,
      [
        result.address.name,
        result.address.email,
        result.address.phone,
        result.address.street,
        result.address.city,
        result.address.state,
        result.address.country,
        result.address.pincode,
        id,
        request.user.userId,
      ],
    );
    const addresses = await getAddresses(db, request.user.userId);
    const address = addresses.find((item) => item.id === String(id));
    if (!address) return response.status(404).json({ message: "Saved address not found." });
    return response.json({ address, addresses, message: "Address updated." });
  } catch (error) {
    console.error("Could not update saved address:", error);
    return response.status(500).json({ message: "Could not update this address." });
  }
}

export async function deleteMySavedAddress(request, response) {
  const id = getAddressId(request, response);
  if (id == null) return undefined;

  let connection;
  let transactionStarted = false;
  try {
    connection = await db.getConnection();
    await connection.beginTransaction();
    transactionStarted = true;
    const [[address]] = await connection.execute(
      `SELECT id, is_default
       FROM user_saved_addresses
       WHERE id = ? AND user_id = ?
       LIMIT 1
       FOR UPDATE`,
      [id, request.user.userId],
    );
    if (!address) {
      await connection.rollback();
      transactionStarted = false;
      return response.status(404).json({ message: "Saved address not found." });
    }
    await connection.execute(
      "DELETE FROM user_saved_addresses WHERE id = ? AND user_id = ?",
      [id, request.user.userId],
    );
    if (address.is_default) {
      const [[nextAddress]] = await connection.execute(
        `SELECT id
         FROM user_saved_addresses
         WHERE user_id = ?
         ORDER BY id ASC
         LIMIT 1
         FOR UPDATE`,
        [request.user.userId],
      );
      if (nextAddress) {
        await connection.execute(
          "UPDATE user_saved_addresses SET is_default = 1 WHERE id = ? AND user_id = ?",
          [nextAddress.id, request.user.userId],
        );
      }
    }
    const addresses = await getAddresses(connection, request.user.userId);
    await connection.commit();
    transactionStarted = false;
    return response.json({ addresses, message: "Address deleted." });
  } catch (error) {
    if (transactionStarted) await connection.rollback();
    console.error("Could not delete saved address:", error);
    return response.status(500).json({ message: "Could not delete this address." });
  } finally {
    if (connection) connection.release();
  }
}
