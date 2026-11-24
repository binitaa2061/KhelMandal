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

module.exports = { sign, isConfigured, buildForm };