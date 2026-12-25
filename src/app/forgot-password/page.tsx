import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import ForgotPasswordForm from "@/components/ui/ForgotPasswordForm";

export default function ForgotPasswordPage() {
  return (
    <div className="mt-20 flex flex-1 flex-col items-center px-4">
      <Card className="w-full max-w-md">
        <CardHeader className="mb-4">
          <CardTitle className="text-center text-3xl">Reset Password</CardTitle>
        </CardHeader>
        <ForgotPasswordForm />
      </Card>
    </div>
  );
}
