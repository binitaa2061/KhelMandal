const isConfigured = () =>
  Boolean(process.env.KHALTI_SECRET_KEY && process.env.KHALTI_BASE_URL);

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
  let response;
  try {
    response = await fetch(`${process.env.KHALTI_BASE_URL}/epayment/initiate/`, {
      method: "POST",
      headers: {
        Authorization: `Key ${process.env.KHALTI_SECRET_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        return_url: returnUrl,
        website_url: websiteUrl,
        amount: Math.round(amount * 100),
        purchase_order_id: transactionUuid,
        purchase_order_name: orderName,
        customer_info: customer,
      }),
    });
  } catch {
    throw new Error("Could not reach Khalti");
  }

  const data = await response.json().catch(() => ({}));
  if (!response.ok || !data.pidx || !data.payment_url) {
    throw new Error("Khalti did not accept the payment request");
  }
  return { pidx: data.pidx, paymentUrl: data.payment_url };
};

module.exports = { isConfigured, initiate };