// OWNER: Saransh. Public contact details for the Data Fiduciary and Grievance Officer (DPDP s.8(9), s.13).
// Set the real values in Vercel env. The defaults are placeholders and the pages say so until they are replaced.
export const GRIEVANCE_RESPONSE_DAYS = 90; // Rules 2025: respond to a grievance within a period not exceeding 90 days

export function grievanceOfficer(env: Record<string, string | undefined> = process.env) {
  const email = env.GRIEVANCE_OFFICER_EMAIL?.trim();
  return {
    name: env.GRIEVANCE_OFFICER_NAME?.trim() || "Grievance Officer (to be appointed)",
    email: email || "grievance@goodloop.invalid",
    address: env.GRIEVANCE_OFFICER_ADDRESS?.trim() || "Address to be published before launch",
    isPlaceholder: !email,
  };
}
