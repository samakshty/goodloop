// Details an organisation must give when it registers. Checked by a platform admin before approval.
import { z } from "zod";

export const STATES = [
  "Andhra Pradesh", "Arunachal Pradesh", "Assam", "Bihar", "Chhattisgarh", "Goa", "Gujarat", "Haryana", "Himachal Pradesh",
  "Jharkhand", "Karnataka", "Kerala", "Madhya Pradesh", "Maharashtra", "Manipur", "Meghalaya", "Mizoram", "Nagaland",
  "Odisha", "Punjab", "Rajasthan", "Sikkim", "Tamil Nadu", "Telangana", "Tripura", "Uttar Pradesh", "Uttarakhand", "West Bengal",
  "Andaman and Nicobar Islands", "Chandigarh", "Dadra and Nagar Haveli and Daman and Diu", "Delhi", "Jammu and Kashmir",
  "Ladakh", "Lakshadweep", "Puducherry",
] as const;

export const SECTORS = [
  "Agriculture", "Animal welfare", "Art and culture", "Children", "Disability", "Disaster management", "Education and literacy",
  "Environment and forests", "Health and family welfare", "Human rights", "Rural development", "Senior citizens",
  "Women's development and empowerment", "Youth and sports", "Other",
] as const;

export const registrationFields = {
  state: z.enum(STATES, { errorMap: () => ({ message: "Choose a state" }) }),
  district: z.string({ required_error: "Enter the district" }).trim().min(2, "Enter the district").max(60, "District is too long"),
  phone: z.preprocess(
    (v) => (typeof v === "string" ? v.replace(/[\s-]/g, "") : v),
    z.string({ required_error: "Enter a phone number" }).regex(/^(\+91|0)?\d{10}$/, "Enter a 10 digit phone number"),
  ),
  darpanId: z
    .string({ required_error: "Enter the Darpan ID" })
    .trim()
    .toUpperCase()
    .regex(/^[A-Z]{2}\/\d{4}\/\d{7}$/, "Enter the Darpan ID like DL/2017/0123456"),
  sector: z.enum(SECTORS, { errorMap: () => ({ message: "Choose a sector" }) }),
};

export const orgSignupSchema = z.object({
  orgName: z.string({ required_error: "Enter the organisation name" }).trim().min(3, "Organisation name must be at least 3 characters").max(80),
  ...registrationFields,
});
