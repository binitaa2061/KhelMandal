// Sends the player's browser to eSewa or Khalti, using what the backend prepared.
//  - Khalti: a normal link.
//  - eSewa: a signed form the browser must submit (POST).
// `env` can be replaced in tests.
export function goToGateway(redirect, env = { document, location: window.location }) {
  if (!redirect || typeof redirect.url !== "string" || !/^https:\/\//.test(redirect.url)) {
    throw new Error("The payment page address is missing.");
  }
  if (!redirect.fields) {
    env.location.assign(redirect.url);
    return;
  }
  const form = env.document.createElement("form");
  form.method = "POST";
  form.action = redirect.url;
  Object.entries(redirect.fields).forEach(([name, value]) => {
    const input = env.document.createElement("input");
    input.type = "hidden";
    input.name = name;
    input.value = String(value);
    form.appendChild(input);
  });
  env.document.body.appendChild(form);
  form.submit();
}