import { z } from "zod";

export const CONTACT_TOPICS = ["onboarding", "booking", "privacy", "security"] as const;

export const ContactInputSchema = z.object({
  name: z.string().trim().min(2, "Please enter your name.").max(100),
  email: z.string().trim().email("Please enter a valid email address.").max(200),
  topic: z.enum(CONTACT_TOPICS),
  message: z
    .string()
    .trim()
    .min(15, "Message must be at least 15 characters.")
    .max(4000, "Message must be 4000 characters or fewer."),
  /** Honeypot: real users never see or fill this field. */
  website: z.string().max(0).optional().default(""),
});

export type ContactInput = z.infer<typeof ContactInputSchema>;

/** `sent` is returned ONLY after the mail provider confirmed acceptance. */
export type ContactResult = { status: "sent" } | { status: "unavailable" };
