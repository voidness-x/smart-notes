"use server";

import { createClient, getUser } from "@/auth/server";
import { handleError } from "@/lib/utils";
import { prisma } from "@/db/prisma";
import {
  validateInput,
  emailSchema,
  passwordSchema,
  userNameSchema,
} from "@/lib/validation";
import { requireAuth, requireRole } from "@/lib/helpers";
import { isValidImageUrl, isValidUUID } from "@/lib/security";

const getAppBaseUrl = () => {
  if (process.env.NEXT_PUBLIC_APP_URL) return process.env.NEXT_PUBLIC_APP_URL.replace(/\/+$/, "");
  if (process.env.NEXT_PUBLIC_BASE_URL) return process.env.NEXT_PUBLIC_BASE_URL.replace(/\/+$/, "");
  if (process.env.VERCEL_URL) return `https://${process.env.VERCEL_URL}`;
  return "http://localhost:3000";
};

const getSupabaseServerEnv = () => ({
  url: process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL || "",
  anonKey:
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    process.env.SUPABASE_ANON_KEY ||
    "",
});

async function ensureUserRecord(userId: string, email: string) {
  await prisma.user.upsert({
    where: { id: userId },
    update: {},
    create: { id: userId, email },
  });
}

export const syncAuthenticatedUserAction = async () => {
  try {
    const user = await getUser();
    if (!user || !user.email) {
      return { errorMessage: "You must be logged in" };
    }
    await ensureUserRecord(user.id, user.email);
    return { errorMessage: null };
  } catch (error) {
    return handleError(error);
  }
};

export const loginAction = async (email: string, password: string) => {
  try {
    const emailValidation = validateInput(emailSchema, email);
    if (!emailValidation.success) {
      return { errorMessage: emailValidation.error, success: false };
    }

    const passwordValidation = validateInput(passwordSchema, password);
    if (!passwordValidation.success) {
      return { errorMessage: "Invalid email or password", success: false };
    }

    const { url, anonKey } = getSupabaseServerEnv();
    if (!url || !anonKey) {
      return {
        errorMessage:
          "Authentication service is not properly configured. Please contact support.",
        success: false,
      };
    }

    const { auth } = await createClient();
    const { data, error } = await auth.signInWithPassword({
      email: emailValidation.data,
      password: passwordValidation.data,
    });

    if (error) {
      const needsConfirm =
        error.message?.toLowerCase().includes("confirm") ?? false;
      return {
        errorMessage: needsConfirm
          ? "Please check your email and click the confirmation link before logging in."
          : "Invalid email or password",
        success: false,
      };
    }

    if (data.user?.id && data.user?.email) {
      try {
        await ensureUserRecord(data.user.id, data.user.email);
      } catch {
        // Non-blocking sync failure during login
      }
    }

    return { errorMessage: null, success: true };
  } catch {
    return {
      errorMessage: "Unable to sign in right now. Please try again.",
      success: false,
    };
  }
};

export const logOutAction = async () => {
  try {
    const { auth } = await createClient();
    const { error } = await auth.signOut();
    if (error) throw error;
    return { errorMessage: null };
  } catch (error) {
    return handleError(error);
  }
};

export const signUpAction = async (email: string, password: string) => {
  try {
    const emailValidation = validateInput(emailSchema, email);
    if (!emailValidation.success) {
      return { errorMessage: emailValidation.error, success: false };
    }

    const passwordValidation = validateInput(passwordSchema, password);
    if (!passwordValidation.success) {
      return { errorMessage: passwordValidation.error, success: false };
    }

    const { auth } = await createClient();
    const baseUrl = getAppBaseUrl();

    const { data, error } = await auth.signUp({
      email: emailValidation.data,
      password: passwordValidation.data,
      options: {
        emailRedirectTo: `${baseUrl}/auth/confirm`,
      },
    });

    if (error || !data.user?.id) {
      return {
        errorMessage:
          "Failed to sign up. Please check your email and password, then try again.",
        success: false,
      };
    }

    await ensureUserRecord(data.user.id, emailValidation.data);

    return {
      errorMessage: null,
      success: true,
      emailConfirmed: data.user.email_confirmed_at !== null,
      emailSent: data.user.confirmation_sent_at !== null,
    };
  } catch {
    return {
      errorMessage: "Failed to sign up. Please try again.",
      success: false,
    };
  }
};

export const updateAvatarAction = async (avatarUrl: string) => {
  try {
    const user = await requireAuth();
    if (!isValidImageUrl(avatarUrl, 1_000_000)) {
      throw new Error("Invalid avatar image. Only PNG, JPEG, WebP, GIF, or HTTPS URLs are allowed.");
    }

    if (user.email) {
      await ensureUserRecord(user.id, user.email);
    }

    await prisma.user.update({
      where: { id: user.id },
      data: { avatarUrl },
    });

    return { errorMessage: null };
  } catch (error) {
    return handleError(error);
  }
};

export const updateUserNameAction = async (name: string) => {
  try {
    const user = await requireAuth();
    const trimmed = name.trim();
    const nameValidation = validateInput(userNameSchema, trimmed);
    if (!nameValidation.success && trimmed !== "") {
      throw new Error(nameValidation.error);
    }

    if (user.email) {
      await ensureUserRecord(user.id, user.email);
    }

    await prisma.user.update({
      where: { id: user.id },
      data: { name: trimmed ? (nameValidation.success ? nameValidation.data : null) : null },
    });

    return { errorMessage: null };
  } catch (error) {
    return handleError(error);
  }
};

export const resendConfirmationEmailAction = async (email: string) => {
  try {
    const emailValidation = validateInput(emailSchema, email);
    if (!emailValidation.success) {
      return { errorMessage: emailValidation.error };
    }

    const { url, anonKey } = getSupabaseServerEnv();
    if (!url || !anonKey) {
      return {
        errorMessage:
          "Email service is not properly configured. Please contact support.",
      };
    }

    const { auth } = await createClient();
    const { error } = await auth.resend({
      type: "signup",
      email: emailValidation.data,
      options: {
        emailRedirectTo: `${getAppBaseUrl()}/auth/confirm`,
      },
    });

    if (error) {
      const msg = error.message?.toLowerCase() || "";
      if (msg.includes("rate limit") || msg.includes("too many")) {
        return {
          errorMessage:
            "Too many requests. Please wait a few minutes before requesting another email.",
        };
      }
      if (msg.includes("already confirmed") || msg.includes("already verified")) {
        return {
          errorMessage: "This email is already confirmed. You can log in now.",
        };
      }
      return {
        errorMessage:
          "If an unconfirmed account exists with this email, a confirmation link has been sent.",
      };
    }

    return { errorMessage: null };
  } catch {
    return {
      errorMessage: "Failed to resend confirmation email. Please try again.",
    };
  }
};

export const resetPasswordAction = async (email: string) => {
  try {
    const emailValidation = validateInput(emailSchema, email);
    if (!emailValidation.success) {
      return { errorMessage: emailValidation.error };
    }

    const { auth } = await createClient();
    await auth.resetPasswordForEmail(emailValidation.data, {
      redirectTo: `${getAppBaseUrl()}/reset-password`,
    });

    return { errorMessage: null };
  } catch {
    return {
      errorMessage: "Failed to send password reset email. Please try again.",
    };
  }
};

export const updatePasswordAction = async (newPassword: string) => {
  try {
    await requireAuth();
    const passwordValidation = validateInput(passwordSchema, newPassword);
    if (!passwordValidation.success) {
      return { errorMessage: passwordValidation.error };
    }

    const { auth } = await createClient();
    const { error } = await auth.updateUser({
      password: passwordValidation.data,
    });

    if (error) {
      return { errorMessage: "Failed to update password. Please try again." };
    }
    return { errorMessage: null };
  } catch {
    return { errorMessage: "Failed to update password. Please try again." };
  }
};

export const getAllUsersAction = async () => {
  try {
    await requireRole(["admin", "supervisor"]);
    const users = await prisma.user.findMany({
      select: {
        id: true,
        email: true,
        name: true,
        createdAt: true,
        lastActiveAt: true,
        role: true,
        blocked: true,
      },
      orderBy: { createdAt: "desc" },
      take: 1000,
    });

    return { errorMessage: null, users };
  } catch (error) {
    return { errorMessage: handleError(error).errorMessage, users: [] };
  }
};

export const promoteToAdminAction = async (userId: string) => {
  try {
    const user = await requireRole(["supervisor"]);
    if (!isValidUUID(userId)) {
      return { errorMessage: "Invalid user ID", success: false };
    }
    if (userId === user.id) {
      return { errorMessage: "You cannot promote yourself", success: false };
    }

    await prisma.user.update({
      where: { id: userId },
      data: { role: "admin" },
    });

    return { errorMessage: null, success: true };
  } catch {
    return { errorMessage: "Failed to promote user", success: false };
  }
};

export const demoteFromAdminAction = async (userId: string) => {
  try {
    const user = await requireRole(["supervisor"]);
    if (!isValidUUID(userId)) {
      return { errorMessage: "Invalid user ID", success: false };
    }
    if (userId === user.id) {
      return { errorMessage: "You cannot demote yourself", success: false };
    }

    const target = await prisma.user.findUnique({
      where: { id: userId },
      select: { role: true },
    });
    if (!target) {
      return { errorMessage: "User not found", success: false };
    }
    if (target.role !== "admin") {
      return { errorMessage: "User is not an admin", success: false };
    }

    await prisma.user.update({
      where: { id: userId },
      data: { role: "user" },
    });

    return { errorMessage: null, success: true };
  } catch {
    return { errorMessage: "Failed to demote user", success: false };
  }
};

export const updateUserActivityAction = async () => {
  try {
    const user = await requireAuth();
    await prisma.user.update({
      where: { id: user.id },
      data: { lastActiveAt: new Date() },
    });
    return { errorMessage: null };
  } catch (error) {
    return handleError(error);
  }
};

export const blockUserAction = async (userId: string) => {
  try {
    const user = await requireRole(["supervisor"]);
    if (!isValidUUID(userId)) {
      return { errorMessage: "Invalid user ID", success: false };
    }
    if (userId === user.id) {
      return { errorMessage: "You cannot block yourself", success: false };
    }

    const target = await prisma.user.findUnique({
      where: { id: userId },
      select: { role: true },
    });
    if (!target) {
      return { errorMessage: "User not found", success: false };
    }
    if (target.role === "supervisor") {
      return { errorMessage: "Cannot block supervisors", success: false };
    }

    await prisma.user.update({
      where: { id: userId },
      data: { blocked: true },
    });

    return { errorMessage: null, success: true };
  } catch {
    return { errorMessage: "Failed to block user", success: false };
  }
};

export const unblockUserAction = async (userId: string) => {
  try {
    await requireRole(["supervisor"]);
    if (!isValidUUID(userId)) {
      return { errorMessage: "Invalid user ID", success: false };
    }

    const target = await prisma.user.findUnique({
      where: { id: userId },
      select: { blocked: true },
    });
    if (!target) {
      return { errorMessage: "User not found", success: false };
    }
    if (!target.blocked) {
      return { errorMessage: "User is not blocked", success: false };
    }

    await prisma.user.update({
      where: { id: userId },
      data: { blocked: false },
    });

    return { errorMessage: null, success: true };
  } catch {
    return { errorMessage: "Failed to unblock user", success: false };
  }
};

export const deleteAccountAction = async (password: string) => {
  try {
    const user = await requireAuth();
    if (!user.email) {
      return { errorMessage: "User email not found", success: false };
    }

    const passwordValidation = validateInput(passwordSchema, password);
    if (!passwordValidation.success) {
      return { errorMessage: "Invalid password", success: false };
    }

    const { url, anonKey } = getSupabaseServerEnv();
    const { createClient: createSupabaseClient } = await import(
      "@supabase/supabase-js"
    );
    const tempClient = createSupabaseClient(url, anonKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    const { error: signInError } = await tempClient.auth.signInWithPassword({
      email: user.email,
      password: passwordValidation.data,
    });

    if (signInError) {
      return {
        errorMessage: "Invalid password. Please try again.",
        success: false,
      };
    }

    await prisma.$transaction(async (tx) => {
      const userWithRelations = await tx.user.findUnique({
        where: { id: user.id },
        include: { collaboratedNotes: { select: { id: true } } },
      });
      if (!userWithRelations) {
        throw new Error("User not found");
      }

      for (const note of userWithRelations.collaboratedNotes) {
        await tx.note.update({
          where: { id: note.id },
          data: { collaborators: { disconnect: { id: user.id } } },
        });
      }

      await tx.user.delete({ where: { id: user.id } });
    });

    if (process.env.SUPABASE_SERVICE_ROLE_KEY && url) {
      try {
        const adminClient = createSupabaseClient(
          url,
          process.env.SUPABASE_SERVICE_ROLE_KEY,
          { auth: { autoRefreshToken: false, persistSession: false } },
        );
        await adminClient.auth.admin.deleteUser(user.id);
      } catch {
        // Ignore auth-provider cleanup failure after DB deletion
      }
    }

    const { auth } = await createClient();
    await auth.signOut();

    return { errorMessage: null, success: true };
  } catch {
    return {
      errorMessage: "Failed to delete account. Please try again.",
      success: false,
    };
  }
};
