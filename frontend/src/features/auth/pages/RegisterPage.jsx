/**
 * Register page: centers the RegisterForm (React Hook Form + Zod).
 */
import { RegisterForm } from "../components/RegisterForm.jsx";

export function RegisterPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-100 py-8">
      <RegisterForm />
    </div>
  );
}
