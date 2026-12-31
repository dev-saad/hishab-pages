// Same steps as the in-app "Delete account" (packages/shared/src/deleteAccount.ts), over plain HTTPS.
const URL_ = "https://gnezdcrttxgvdxagblvk.supabase.co";
const KEY = "sb_publishable_wuSN-dlPhcslCGOB2BaL0g_CrcQ1ib2";

const call = async (path, { token, method = "POST", body } = {}) => {
  const headers = { apikey: KEY, "content-type": "application/json" };
  if (token) headers.authorization = `Bearer ${token}`;
  const response = await fetch(URL_ + path, { method, headers, body: body && JSON.stringify(body) });
  const text = await response.text();
  const data = text ? JSON.parse(text) : null;
  if (!response.ok) throw new Error(data?.msg || data?.message || `Error ${response.status}`);
  return data;
};

async function remove(email, password) {
  const { access_token: token } = await call("/auth/v1/token?grant_type=password", { body: { email, password } });
  const paths = new Set(await call("/rest/v1/rpc/my_receipt_paths", { token, body: {} }));
  const members = await call("/rest/v1/family_members?select=user_id", { token, method: "GET" });
  if (members.length === 1) {
    const entries = await call("/rest/v1/remit_entries?select=receipt_path&receipt_path=not.is.null", { token, method: "GET" });
    entries.forEach((entry) => paths.add(entry.receipt_path));
  }
  if (paths.size) await call("/storage/v1/object/receipts", { token, method: "DELETE", body: { prefixes: [...paths] } });
  await call("/rest/v1/rpc/delete_own_account", { token, body: {} });
}

document.getElementById("form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const status = document.getElementById("status");
  const button = document.getElementById("go");
  button.disabled = true;
  status.textContent = "Deleting…";
  try {
    await remove(document.getElementById("email").value.trim(), document.getElementById("password").value);
    status.textContent = "Your account and data have been deleted.";
    event.target.reset();
  } catch (error) {
    status.textContent = `Not deleted: ${error.message}`;
  }
  button.disabled = false;
});
