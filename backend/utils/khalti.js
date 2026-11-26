const isConfigured = () =>
  Boolean(process.env.KHALTI_SECRET_KEY && process.env.KHALTI_BASE_URL);

const call = async (path, body) => {
  let response;
  try {
    response = await fetch(`${process.env.KHALTI_BASE_URL}${path}`, {
      method: "POST",
      headers: {
        Authorization: `Key ${process.env.KHALTI_SECRET_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(10000),
    });
  } catch {
    throw new Error("Could not reach Khalti");
  }
  const data = await response.json().catch(() => ({}));
  return { ok: response.ok, data };
};

// Starts a Khalti payment. Amounts to Khalti are in paisa (1 Rs = 100 paisa).
// Returns { pidx, paymentUrl } or throws an Error with a safe message.
const initiate = async ({
  amount,
  transactionUuid,
  returnUrl,
  websiteUrl,
  orderName,
  customer,
}) => {
  const { ok, data } = await call("/epayment/initiate/", {
    return_url: returnUrl,
    website_url: websiteUrl,
    amount: Math.round(amount * 100),
    purchase_order_id: transactionUuid,
    purchase_order_name: orderName,
    customer_info: customer,
  });
  if (!ok || !data.pidx || !data.payment_url) {
    throw new Error("Khalti did not accept the payment request");
  }
  return { pidx: data.pidx, paymentUrl: data.payment_url };
};

// Asks Khalti directly what happened to a payment.
// Returns { status, transactionId, totalAmount } (status is Khalti's word, e.g. Completed;
// totalAmount is converted back to rupees)
const lookup = async (pidx) => {
  const { ok, data } = await call("/epayment/lookup/", { pidx });
  if (!ok || typeof data.status !== "string") {
    throw new Error("Khalti gave an unexpected answer");
  }
  return {
    status: data.status,
    transactionId: data.transaction_id ? String(data.transaction_id) : undefined,
    totalAmount: data.total_amount !== undefined ? Number(data.total_amount) / 100 : undefined,
  };
};

module.exports = { isConfigured, initiate, lookup };