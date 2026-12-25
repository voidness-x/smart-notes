"use server";

import { createClient, getUser } from "@/auth/server";
import { prisma } from "@/db/prisma";
import { getSiteUrl, getSupabaseConfig } from "@/lib/env";
import {
  ensureUserRecord,
  requireAuth,
  requireRole,
  safeError,
} from "@/lib/helpers";
import { isValidImageUrl, isValidUUID } from "@/lib/security";
import {
  emailSchema,
  passwordSchema,
  userNameSchema,
  validateInput,
} from "@/lib/validation";

export const syncAuthenticatedUserAction = async () => {
  try {
    const user = await getUser();
    if (!user?.email) return { errorMessage: "You must be logged in" };
    await ensureUserRecord(user.id, user.email);
    return { errorMessage: null };
  } catch (error) {
    return safeError(error);
  }
};

export const loginAction = async (email: string, password: string) => {
  try {
    const emailRes = validateInput(emailSchema, email);
    if (!emailRes.success) return { errorMessage: emailRes.error, success: false };

    const passwordRes = validateInput(passwordSchema, password);
    if (!passwordRes.success) {
      return { errorMessage: "Invalid email or password", success: false };
    }

    const { url, anonKey } = getSupabaseConfig();
    if (!url || !anonKey) {
      return {
        errorMessage: "Authentication service is not properly configured.",
        success: false,
      };
    }

    const { auth } = await createClient();
    const { data, error } = await auth.signInWithPassword({
      email: emailRes.data,
      password: passwordRes.data,
    });

    if (error) {
      const needsConfirm = error.message?.toLowerCase().includes("confirm") ?? false;
      return {
        errorMessage: needsConfirm
          ? "Please check your email and click the confirmation link before logging in."
          : "Invalid email or password",
        success: false,
      };
    }

    if (data.user?.id && data.user.email) {
      try {
        await ensureUserRecord(data.user.id, data.user.email);
      } catch {
        // Non-blocking sync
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
    return safeError(error, "Failed to log out.");
  }
};

export const signUpAction = async (email: string, password: string) => {
  try {
    const emailRes = validateInput(emailSchema, email);
    if (!emailRes.success) return { errorMessage: emailRes.error, success: false };

    const passwordRes = validateInput(passwordSchema, password);
    if (!passwordRes.success) {
      return { errorMessage: passwordRes.error, success: false };
    }

    const { auth } = await createClient();
    const { data, error } = await auth.signUp({
      email: emailRes.data,
      password: passwordRes.data,
      options: { emailRedirectTo: `${getSiteUrl()}/auth/callback?next=/notes` },
    });

    if (error || !data.user?.id) {
      return {
        errorMessage: "Failed to sign up. Please check your details and try again.",
        success: false,
      };
    }

    await ensureUserRecord(data.user.id, emailRes.data);

    return {
      errorMessage: null,
      success: true,
      emailConfirmed: data.user.email_confirmed_at !== null,
      emailSent: data.user.confirmation_sent_at !== null,
    };
  } catch {
    return { errorMessage: "Failed to sign up. Please try again.", success: false };
  }
};

export const resendConfirmationEmailAction = async (email: string) => {
  try {
    const emailRes = validateInput(emailSchema, email);
    if (!emailRes.success) return { errorMessage: emailRes.error };

    const { url, anonKey } = getSupabaseConfig();
    if (!url || !anonKey) {
      return { errorMessage: "Email service is not properly configured." };
    }

    const { auth } = await createClient();
    const { error } = await auth.resend({
      type: "signup",
      email: emailRes.data,
      options: { emailRedirectTo: `${getSiteUrl()}/auth/callback?next=/notes` },
    });

    if (error) {
      const msg = error.message?.toLowerCase() ?? "";
      if (msg.includes("rate limit") || msg.includes("too many")) {
        return { errorMessage: "Too many requests. Please wait a few minutes." };
      }
      if (msg.includes("already confirmed") || msg.includes("already verified")) {
        return { errorMessage: "This email is already confirmed. You can log in now." };
      }
    }

    return { errorMessage: null };
  } catch {
    return { errorMessage: "Failed to resend confirmation email." };
  }
};

export const resetPasswordAction = async (email: string) => {
  try {
    const emailRes = validateInput(emailSchema, email);
    if (!emailRes.success) return { errorMessage: emailRes.error };

    const { auth } = await createClient();
    await auth.resetPasswordForEmail(emailRes.data, {
      redirectTo: `${getSiteUrl()}/auth/callback?next=/reset-password`,
    });

    return { errorMessage: null };
  } catch {
    return { errorMessage: "Failed to send password reset email." };
  }
};

export const updatePasswordAction = async (newPassword: string) => {
  try {
    await requireAuth();
    const passwordRes = validateInput(passwordSchema, newPassword);
    if (!passwordRes.success) return { errorMessage: passwordRes.error };

    const { auth } = await createClient();
    const { error } = await auth.updateUser({ password: passwordRes.data });
    if (error) return { errorMessage: "Failed to update password." };
    return { errorMessage: null };
  } catch (error) {
    return safeError(error, "Failed to update password.");
  }
};

export const updateAvatarAction = async (avatarUrl: string) => {
  try {
    const user = await requireAuth();
    if (!isValidImageUrl(avatarUrl, 1_000_000)) {
      return {
        errorMessage: "Only PNG, JPEG, WebP, GIF, or HTTPS avatar images are allowed.",
      };
    }
    if (user.email) await ensureUserRecord(user.id, user.email);
    await prisma.user.update({ where: { id: user.id }, data: { avatarUrl } });
    return { errorMessage: null };
  } catch (error) {
    return safeError(error, "Failed to update avatar.");
  }
};

export const updateUserNameAction = async (name: string) => {
  try {
    const user = await requireAuth();
    const trimmed = name.trim();
    const nameRes = validateInput(userNameSchema, trimmed);
    if (!nameRes.success && trimmed !== "") return { errorMessage: nameRes.error };

    if (user.email) await ensureUserRecord(user.id, user.email);
    await prisma.user.update({
      where: { id: user.id },
      data: { name: trimmed && nameRes.success ? nameRes.data : null },
    });
    return { errorMessage: null };
  } catch (error) {
    return safeError(error, "Failed to update name.");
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
    return safeError(error);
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
        avatarUrl: true,
        role: true,
        blocked: true,
        createdAt: true,
        lastActiveAt: true,
        _count: {
          select: { notes: true, supportTickets: true },
        },
      },
      orderBy: { createdAt: "desc" },
      take: 1000,
    });
    return { errorMessage: null, users };
  } catch (error) {
    return { ...safeError(error, "Failed to fetch users."), users: [] };
  }
};

async function supervisorManageUser(
  userId: string,
  action: "promote" | "demote" | "block" | "unblock",
) {
  try {
    const actor = await requireRole(["supervisor"]);
    if (!isValidUUID(userId)) {
      return { errorMessage: "Invalid user ID", success: false };
    }
    if (userId === actor.id && action !== "unblock") {
      return { errorMessage: `You cannot ${action} yourself`, success: false };
    }

    const target = await prisma.user.findUnique({
      where: { id: userId },
      select: { role: true, blocked: true },
    });
    if (!target) return { errorMessage: "User not found", success: false };

    if (action === "demote" && target.role !== "admin") {
      return { errorMessage: "User is not an admin", success: false };
    }
    if (action === "block" && target.role === "supervisor") {
      return { errorMessage: "Cannot block supervisors", success: false };
    }
    if (action === "unblock" && !target.blocked) {
      return { errorMessage: "User is not blocked", success: false };
    }

    const data =
      action === "promote"
        ? { role: "admin" }
        : action === "demote"
          ? { role: "user" }
          : action === "block"
            ? { blocked: true }
            : { blocked: false };

    await prisma.user.update({ where: { id: userId }, data });
    return { errorMessage: null, success: true };
  } catch (error) {
    return { ...safeError(error, `Failed to ${action} user.`), success: false };
  }
}

export async function promoteToAdminAction(userId: string) {
  return supervisorManageUser(userId, "promote");
}

export async function demoteFromAdminAction(userId: string) {
  return supervisorManageUser(userId, "demote");
}

export async function blockUserAction(userId: string) {
  return supervisorManageUser(userId, "block");
}

export async function unblockUserAction(userId: string) {
  return supervisorManageUser(userId, "unblock");
}

export const deleteAccountAction = async (password: string) => {
  try {
    const user = await requireAuth();
    if (!user.email) return { errorMessage: "User email not found", success: false };

    const passwordRes = validateInput(passwordSchema, password);
    if (!passwordRes.success) {
      return { errorMessage: "Invalid password", success: false };
    }

    const { url, anonKey } = getSupabaseConfig();
    const { createClient: createSupabaseClient } = await import(
      "@supabase/supabase-js"
    );
    const verifier = createSupabaseClient(url, anonKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });
    const { error: signInError } = await verifier.auth.signInWithPassword({
      email: user.email,
      password: passwordRes.data,
    });
    if (signInError) {
      return { errorMessage: "Invalid password", success: false };
    }

    await prisma.$transaction(async (tx) => {
      const existing = await tx.user.findUnique({
        where: { id: user.id },
        include: { collaboratedNotes: { select: { id: true } } },
      });
      if (!existing) throw new Error("User not found");

      for (const note of existing.collaboratedNotes) {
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
        // Non-blocking cleanup
      }
    }

    const { auth } = await createClient();
    await auth.signOut();
    return { errorMessage: null, success: true };
  } catch (error) {
    return { ...safeError(error, "Failed to delete account."), success: false };
  }
};
