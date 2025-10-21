import * as z from "zod";

export const profileSchema = z.object({
  firstName: z.string().min(2, "First name must be at least 2 characters"),
  lastName: z.string().min(2, "Last name must be at least 2 characters"),
  email: z.string().email("Please enter a valid email address"),
  phone: z
    .string()
    .regex(/^[0-9]{10,15}$/, "Phone must contain 10 to 15 digits")
    .optional()
    .or(z.literal("")),
  dateOfBirth: z
    .date()
    .max(new Date(), { message: "Date of birth must be in the past" })
    .optional(),
  targetBand: z
    .enum(["6.0", "6.5", "7.0", "7.5", "8.0", "8.5", "9.0"])
    .optional()
    .or(z.literal("")),
  examDate: z
    .date()
    .min(new Date(), { message: "Exam date must be in the future" })
    .optional(),
  studyGoals: z.string().max(500, "Study goals must be under 500 characters").optional().or(z.literal("")),
});

export function serializeProfileData(data) {
  return {
    ...data,
    dateOfBirth: data.dateOfBirth ? data.dateOfBirth.toISOString() : undefined,
    examDate: data.examDate ? data.examDate.toISOString() : undefined,
  };
}

