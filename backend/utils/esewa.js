const crypto = require("crypto");

// HMAC-SHA256 signature, Base64, over "name=value,name=value" in the listed order
const sign = (fields, signedFieldNames) => {
  const message = signedFieldNames
    .split(",")
    .map((name) => `${name}=${fields[name]}`)
    .join(",");
  return crypto
    .createHmac("sha256", process.env.ESEWA_SECRET_KEY)
    .update(message)
    .digest("base64");
};

const isConfigured = () =>
  Boolean(
    process.env.ESEWA_PRODUCT_CODE &&
      process.env.ESEWA_SECRET_KEY &&
      process.env.ESEWA_FORM_URL
  );

// Fields the player's browser submits to eSewa
const buildForm = ({ amount, transactionUuid, successUrl, failureUrl }) => {
  const signedFieldNames = "total_amount,transaction_uuid,product_code";
  const fields = {
    amount: String(amount),
    tax_amount: "0",
    product_service_charge: "0",
    product_delivery_charge: "0",
    total_amount: String(amount),
    transaction_uuid: transactionUuid,
    product_code: process.env.ESEWA_PRODUCT_CODE,
    success_url: successUrl,
    failure_url: failureUrl,
    signed_field_names: signedFieldNames,
  };
  fields.signature = sign(fields, signedFieldNames);
  return { url: process.env.ESEWA_FORM_URL, fields };
};

// Reads the Base64 "data" eSewa adds to our success address and checks its signature.
// Returns the decoded fields, or null if anything looks wrong.
// (This only proves the data came from eSewa. The payment is still confirmed
// by asking eSewa's status API.)
const readReturnData = (encoded) => {
  try {
    if (typeof encoded !== "string" || encoded.length > 4000) return null;
    const data = JSON.parse(Buffer.from(encoded, "base64").toString("utf8"));
    if (typeof data.signed_field_names !== "string" || typeof data.signature !== "string") {
      return null;
    }
    const names = data.signed_field_names.split(",");
    if (!names.every((n) => typeof data[n] === "string" || typeof data[n] === "number")) {
      return null;
    }
    const expected = Buffer.from(sign(data, data.signed_field_names));
    const given = Buffer.from(data.signature);
    if (expected.length !== given.length || !crypto.timingSafeEqual(expected, given)) {
      return null;
    }
    return data;
  } catch {
    return null;
  }
};

// Asks eSewa directly what happened to a payment.
// Returns { status, refId, totalAmount } (status is eSewa's word, e.g. COMPLETE)
const checkStatus = async ({ transactionUuid, amount }) => {
  const url = new URL(
    process.env.ESEWA_STATUS_URL ||
      "https://uat.esewa.com.np/api/epay/transaction/status/"
  );
  url.searchParams.set("product_code", process.env.ESEWA_PRODUCT_CODE);
  url.searchParams.set("total_amount", String(amount));
  url.searchParams.set("transaction_uuid", transactionUuid);

  let response;
  try {
    response = await fetch(url, { signal: AbortSignal.timeout(10000) });
  } catch {
    throw new Error("Could not reach eSewa");
  }
  const data = await response.json().catch(() => null);
  if (!data || typeof data.status !== "string") {
    throw new Error("eSewa gave an unexpected answer");
  }
  return {
    status: data.status,
    refId: data.ref_id ? String(data.ref_id) : undefined,
    totalAmount: data.total_amount !== undefined ? Number(data.total_amount) : undefined,
  };
};

module.exports = { sign, isConfigured, buildForm, readReturnData, checkStatus };