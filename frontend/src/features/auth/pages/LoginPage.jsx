/**
 * Login page: centers the LoginForm (React Hook Form + Zod).
 */
import { LoginForm } from "../components/LoginForm.jsx";

export function LoginPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-100">
      <LoginForm />
    </div>
  );
}
